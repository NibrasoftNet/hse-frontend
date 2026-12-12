import { createAuthClient } from "better-auth/client"
import { organizationClient } from "better-auth/client/plugins"
import {
  organizationAccessControl,
  organizationRoles,
  PERMISSIONS,
  type AppPermissions,
  type Workspace,
} from "./permissions"

/**
 * The Better Auth client, configured with the same organization access
 * control as the API.
 *
 * Session and invitation calls keep using the generated API client; this
 * client exists so authorization decisions go through Better Auth's
 * organization plugin rather than through role-name comparisons in the UI.
 */
export const authClient = createAuthClient({
  baseURL:
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:5020",
  plugins: [
    organizationClient({
      ac: organizationAccessControl,
      roles: organizationRoles,
    }),
  ],
})

const checkRolePermission = authClient.organization
  .checkRolePermission as (data: {
  role: string
  permissions: AppPermissions
}) => boolean

/**
 * Whether a member role grants a permission.
 *
 * Better Auth stores several roles as a comma-separated list
 * (`owner,SUPERADMIN`). The plugin splits that list and authorizes the
 * request when any of the roles allows it, so the raw value returned by
 * `organization/get-active-member-role` can be passed straight through.
 */
export function roleHasPermission(
  role: string | null | undefined,
  permissions: AppPermissions
): boolean {
  if (!role) return false
  return checkRolePermission({ role, permissions })
}

/**
 * The workspace a role lands on.
 *
 * The Super Admin workspace wins over the operational ones: a member who
 * holds the administration permissions must not be routed into the finding
 * workflow by a second role.
 */
export function workspaceForRole(
  role: string | null | undefined
): Workspace | undefined {
  if (roleHasPermission(role, PERMISSIONS.adminWorkspace)) return "admin"
  if (roleHasPermission(role, PERMISSIONS.clientWorkspace)) return "client"
  if (roleHasPermission(role, PERMISSIONS.contractorWorkspace)) {
    return "contractor"
  }
  return undefined
}
