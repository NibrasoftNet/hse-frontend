'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { Organization } from '@workspace/api-client';
import {
  useAcceptInvitationMutation,
  useActiveMemberRoleQuery,
  useOrganizationsQuery,
  useSessionQuery,
  useSetActiveOrganizationMutation,
  useSignInMutation,
  useSignOutMutation,
  type SessionData,
} from './auth-service';
import { errorMessage, errorStatus } from '../api-errors';
import { requestHeaders } from '../mutation';
import { roleHasPermission, workspaceForRole } from './auth-client';
import { PERMISSIONS } from './permissions';

export type AuthContextValue = {
  session: SessionData | null | undefined;
  role?: string;
  roleResolved: boolean;
  organizations: Organization[];
  isLoading: boolean;
  error?: string;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setActiveOrganization: (organizationId: string) => Promise<void>;
  acceptInvitation: (input: {
    token: string;
    password: string;
    name?: string;
  }) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function hasNoActiveOrganizationCode(value: unknown): boolean {
  if (typeof value === 'string') {
    return value === 'NO_ACTIVE_ORGANIZATION';
  }
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    record.code === 'NO_ACTIVE_ORGANIZATION' ||
    ['body', 'message', 'errors', 'cause'].some((key) =>
      hasNoActiveOrganizationCode(record[key])
    )
  );
}

/**
 * The landing page of a member, decided by the permissions Better Auth grants
 * to its role rather than by the role name.
 *
 * The role arrives as a comma-separated list (`owner,SUPERADMIN`), so a
 * string comparison would misroute the Super Admin into the client dashboard.
 */
export function dashboardPath(role?: string) {
  return `/dashboard/${workspaceForRole(role) ?? 'client'}`;
}

/**
 * Persona and capability helpers, all evaluated through Better Auth's
 * organization access control.
 *
 * The Super Admin holds no operational finding permission, so it is not a
 * client persona and can neither initiate nor approve a finding.
 */
export function isContractorRole(role?: string): boolean {
  return roleHasPermission(role, PERMISSIONS.contractorWorkspace);
}

export function isClientRole(role?: string): boolean {
  return roleHasPermission(role, PERMISSIONS.clientWorkspace);
}

export function canApprove(role?: string): boolean {
  return roleHasPermission(role, PERMISSIONS.approveFinding);
}

export function canInitiate(role?: string): boolean {
  return roleHasPermission(role, PERMISSIONS.createFinding);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const sessionQuery = useSessionQuery();
  const session = sessionQuery.data as SessionData | null | undefined;
  const organizationsQuery = useOrganizationsQuery(Boolean(session));
  const organizations = organizationsQuery.data ?? [];
  const sessionActiveOrganizationId = session?.session.activeOrganizationId;
  const [forceOrganizationSelection, setForceOrganizationSelection] =
    useState(false);
  const activeOrganizationId =
    !forceOrganizationSelection &&
    organizations.some(
      (organization) => organization.id === sessionActiveOrganizationId
    )
      ? sessionActiveOrganizationId
      : undefined;
  const roleQuery = useActiveMemberRoleQuery(activeOrganizationId);
  const roleHasNoActiveOrganization = hasNoActiveOrganizationCode(
    roleQuery.error
  );

  const roleRecoveryAttempt = useRef<string | null>(null);
  useEffect(() => {
    if (
      !session ||
      !sessionActiveOrganizationId ||
      !roleHasNoActiveOrganization
    ) {
      return;
    }

    const key = `${session.user.id}:${sessionActiveOrganizationId}`;
    if (roleRecoveryAttempt.current === key) {
      return;
    }

    roleRecoveryAttempt.current = key;
    setForceOrganizationSelection(true);
  }, [session, sessionActiveOrganizationId, roleHasNoActiveOrganization]);

  const refreshSession = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [{ _id: 'getSession' }] }),
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'getApiAuthOrganizationGetActiveMemberRole' }],
      }),
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'getApiAuthOrganizationList' }],
      }),
    ]);
  }, [queryClient]);

  const signInMutation = useSignInMutation();
  const signOutMutation = useSignOutMutation();
  const activeOrganizationMutation = useSetActiveOrganizationMutation();
  const acceptInvitationMutation = useAcceptInvitationMutation();

  // The endpoint answers with the role of the member in the active
  // organization. The contract does not describe the answer, so the value is
  // read through the shape of the endpoint.
  const role = (roleQuery.data as { role?: string } | undefined)?.role;

  // Better Auth leaves `activeOrganizationId` empty after sign-in. Pick the
  // user's first current membership if the session has no active organization
  // or refers to an organization the user no longer belongs to.
  const activationAttempt = useRef<string | null>(null);
  useEffect(() => {
    if (!session || activeOrganizationId || !organizationsQuery.isSuccess) {
      return;
    }
    const organization = organizations[0];
    if (!organization) {
      return;
    }
    const key = `${session.user.id}:${organization.id}:${forceOrganizationSelection}`;
    if (activationAttempt.current === key) {
      return;
    }
    activationAttempt.current = key;
    void activeOrganizationMutation
      .mutateAsync({ body: { organizationId: organization.id } })
      .then(async () => {
        await refreshSession();
        if (forceOrganizationSelection) {
          setForceOrganizationSelection(false);
        }
      })
      .catch(() => undefined);
  }, [
    session,
    activeOrganizationId,
    organizations,
    organizationsQuery.isSuccess,
    forceOrganizationSelection,
    activeOrganizationMutation,
    refreshSession,
  ]);

  const unauthorized = errorStatus(sessionQuery.error) === 401;
  const authError = unauthorized
    ? undefined
    : (sessionQuery.error ??
      signInMutation.error ??
      activeOrganizationMutation.error ??
      roleQuery.error ??
      organizationsQuery.error);
  const membershipError =
    session && organizationsQuery.isSuccess && organizations.length === 0
      ? 'No organization membership is available for this account.'
      : undefined;

  const value = useMemo<AuthContextValue>(() => {
    // An unauthorized answer to the session request only means that no
    // member is signed in, so it is not reported as a failure.
    return {
      session: unauthorized ? null : session,
      role,
      roleResolved: roleQuery.isFetched && !roleQuery.isError,
      organizations,
      isLoading:
        sessionQuery.isLoading ||
        organizationsQuery.isLoading ||
        roleQuery.isLoading ||
        signInMutation.isPending ||
        signOutMutation.isPending ||
        activeOrganizationMutation.isPending ||
        acceptInvitationMutation.isPending,
      error: authError ? errorMessage(authError) : membershipError,
      signIn: async (email, password) => {
        await signInMutation.mutateAsync({ body: { email, password } });
        // The session, the role, and the organizations of the member are read
        // again, so the landing page knows the workspace of the new session.
        await refreshSession();
      },
      signOut: async () => {
        await signOutMutation.mutateAsync({});
        // The session no longer exists, so the reads report the visitor again.
        await refreshSession();
        // The signed-out member leaves the protected screens of the
        // application, because no screen may stay open without a session.
        router.replace('/sign-in');
      },
      setActiveOrganization: async (organizationId) => {
        await activeOrganizationMutation.mutateAsync({
          body: { organizationId },
        });
        // The role of the member changes with the organization.
        await refreshSession();
      },
      acceptInvitation: async (input) => {
        await acceptInvitationMutation.mutateAsync({
          body: input,
          headers: requestHeaders,
        });
      },
    };
  }, [
    session,
    role,
    authError,
    unauthorized,
    membershipError,
    roleQuery.isFetched,
    roleQuery.isError,
    roleQuery.isLoading,
    organizations,
    organizationsQuery.isLoading,
    sessionQuery.isLoading,
    signInMutation.isPending,
    signOutMutation.isPending,
    activeOrganizationMutation.isPending,
    acceptInvitationMutation.isPending,
    signInMutation,
    signOutMutation,
    activeOrganizationMutation,
    acceptInvitationMutation,
    refreshSession,
    router,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
