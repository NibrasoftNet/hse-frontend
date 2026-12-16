'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  getApiAuthOrganizationGetActiveMemberRoleOptions,
  getApiAuthOrganizationListOptions,
  getSessionOptions,
  invitationsControllerAcceptV1Mutation,
  invitationsControllerPreviewV1Options,
  setActiveOrganizationMutation,
  signInEmailMutation,
  signOutMutation,
} from '@workspace/api-client/tanstack';
import type { Organization, Session, User } from '@workspace/api-client';
import { requestHeaders } from '../mutation';
import '../api';

/** The session of the signed-in member, as the API reports it. */
export type SessionData = {
  user: User & { active?: boolean };
  session: Session & { activeOrganizationId?: string };
};

/** The organizations a member belongs to. */
export type OrganizationList = Organization[];

/**
 * The signed-in session.
 *
 * Better Auth answers an unauthenticated request with `401`. That is not a
 * failure of the application but the ordinary state of a visitor, so the
 * request is never retried and the caller decides what an unauthorized
 * answer means.
 */
export function useSessionQuery() {
  return useQuery({
    ...getSessionOptions(),
    retry: false,
  });
}

/** The organizations the signed-in member belongs to. */
export function useOrganizationsQuery(enabled = true) {
  return useQuery({
    ...getApiAuthOrganizationListOptions(),
    retry: false,
    enabled,
  });
}

/**
 * The role of the member in the active organization.
 *
 * Better Auth stores several roles as a comma-separated list
 * (`owner,SUPERADMIN`), so the raw value is kept exactly as it arrives and
 * the permission helpers split it.
 */
export function useActiveMemberRoleQuery(activeOrganizationId?: string) {
  const options = getApiAuthOrganizationGetActiveMemberRoleOptions();

  return useQuery({
    ...options,
    queryKeyHashFn: (queryKey) =>
      `${JSON.stringify(queryKey)}:${activeOrganizationId ?? ''}`,
    retry: false,
    enabled: Boolean(activeOrganizationId),
  });
}

/** Signs a member in with their email address and password. */
export function useSignInMutation() {
  return useMutation(signInEmailMutation());
}

/** Ends the session of the member. */
export function useSignOutMutation() {
  return useMutation(signOutMutation());
}

/** Makes an organization the active one of the member. */
export function useSetActiveOrganizationMutation() {
  return useMutation(setActiveOrganizationMutation());
}

/** Accepts an invitation and creates or unlocks the account behind it. */
export function useAcceptInvitationMutation() {
  return useMutation(invitationsControllerAcceptV1Mutation());
}

/** Reads an invitation before it is accepted. */
export function useInvitationPreviewQuery(token: string | undefined) {
  return useQuery({
    ...invitationsControllerPreviewV1Options({
      path: { token: token ?? '' },
      headers: requestHeaders,
    }),
    enabled: Boolean(token),
    retry: false,
  });
}
