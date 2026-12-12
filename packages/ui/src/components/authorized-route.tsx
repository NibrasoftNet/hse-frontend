'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { DashboardLoading } from '@workspace/ui/components/dashboard-loading';
import { useAuth } from '@workspace/hse/auth-context';
import { workspaceForRole } from '@workspace/hse/auth-client';
import { usePermission } from '@workspace/hse/use-permissions';
import type { AppPermissions, Workspace } from '@workspace/hse/permissions';

const RESERVED_SEGMENTS = new Set([
  'accept-invitation',
  'analytics',
  'auth',
  'dashboard',
  'findings',
  'queues',
  'sign-in',
  'sign-up',
]);

/**
 * The entry point of a workspace.
 *
 * The tenant-aware apps (`client` and `contractor`) keep every route under a
 * dynamic first segment, while the Super Admin app uses the shared
 * `/dashboard` tree.
 */
export function workspacePath(workspace: Workspace | undefined, tenant?: string) {
  if (workspace === 'admin') return '/dashboard/admin';
  if (workspace === 'contractor') {
    return tenant ? `/${tenant}/analytics/contractor` : '/dashboard/contractor';
  }
  return tenant ? `/${tenant}/dashboard/client` : '/dashboard/client';
}

function fallbackPath(pathname: string, role?: string) {
  const firstSegment = pathname.split('/').filter(Boolean)[0];
  const tenant =
    firstSegment && !RESERVED_SEGMENTS.has(firstSegment)
      ? firstSegment
      : undefined;
  return workspacePath(workspaceForRole(role), tenant);
}

/**
 * A dashboard screen guarded by a Better Auth permission.
 *
 * The screen names the capability it needs (`workspace: ['admin']`,
 * `finding: ['create']`, …) instead of a list of role names, and the
 * organization access control decides whether the member may open it. A
 * member without the permission is sent to their own workspace; when the
 * member has no workspace that contains the current route, the screen
 * explains the refusal instead of redirecting in a loop.
 */
export function AuthorizedRoute({
  title,
  description,
  permissions,
  redirectTo,
  children,
}: {
  title?: string;
  description?: string;
  /** The Better Auth permission required to open the screen. */
  permissions?: AppPermissions;
  redirectTo?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, role, isLoading } = useAuth();
  const { allowed, resolved } = usePermission(permissions);

  const unauthorized = Boolean(session && resolved && !allowed);
  const target = redirectTo ?? fallbackPath(pathname, role);
  // Never redirect a route onto itself: that is how a misconfigured guard
  // turns into an endless navigation cycle.
  const canRedirect = unauthorized && target !== pathname;

  useEffect(() => {
    if (canRedirect) {
      router.replace(target);
    }
  }, [canRedirect, router, target]);

  if ((isLoading && !session) || (unauthorized && canRedirect)) {
    return <DashboardLoading />;
  }

  if (unauthorized) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Access restricted
        </h1>
        <p className="text-muted-foreground text-sm">
          Your role does not grant access to this screen. Use the navigation to
          open one of the areas available to you.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {title || description ? (
        <div className="flex flex-col gap-1">
          {title ? (
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          ) : null}
          {description ? (
            <p className="text-muted-foreground text-sm">{description}</p>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}
