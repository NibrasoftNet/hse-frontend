'use client';

import { useAuth } from './auth/auth-context';
import { roleHasPermission, workspaceForRole } from './auth/auth-client';
import type { AppPermissions, Workspace } from './auth/permissions';

export type PermissionState = {
  /** Whether the active member role grants the permission. */
  allowed: boolean;
  /** Whether the member role has been loaded, so `allowed` is final. */
  resolved: boolean;
};

/**
 * Evaluates a permission with Better Auth's organization plugin.
 *
 * Pass `undefined` for a screen every signed-in member may open. The check is
 * synchronous because the role statements ship with the frontend, so a route
 * or a button does not need an extra request to decide whether to render.
 */
export function usePermission(permissions?: AppPermissions): PermissionState {
  const { role, roleResolved } = useAuth();

  if (!permissions) {
    return { allowed: true, resolved: roleResolved };
  }

  return {
    allowed: roleHasPermission(role, permissions),
    resolved: roleResolved,
  };
}

/** The workspace the signed-in member belongs to. */
export function useWorkspace(): { workspace?: Workspace; resolved: boolean } {
  const { role, roleResolved } = useAuth();
  return { workspace: workspaceForRole(role), resolved: roleResolved };
}
