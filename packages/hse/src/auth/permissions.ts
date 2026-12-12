import { createAccessControl } from 'better-auth/plugins/access';
import {
  defaultRoles,
  defaultStatements,
} from 'better-auth/plugins/organization/access';

/**
 * The access-control statements of the platform.
 *
 * This mirrors `hse-backend/src/auth/organization/organization.permissions.ts`
 * and must stay in sync with it: the API authorizes requests with these
 * statements through Better Auth's organization plugin, and the frontends
 * evaluate them locally with the organization client plugin. Keeping the
 * statements identical is what makes a UI check agree with the API check.
 *
 * - `workspace`: the persona entry points (specification section 7).
 * - `user`, `category`, `project`: the Super Admin functions (section 3.4).
 * - `finding`: the operational capabilities of the RBAC table (section 8).
 */
export const organizationStatements = {
  ...defaultStatements,
  organization: ['create', 'read', 'update', 'delete'],
  workspace: ['admin', 'client', 'contractor'],
  user: ['create', 'read', 'update', 'deactivate'],
  category: ['create', 'read', 'update', 'deactivate'],
  project: ['create', 'read', 'update', 'delete'],
  finding: [
    'create',
    'read',
    'update',
    'submit',
    'approve',
    'verify',
    'respond',
    'request-extension',
    'review-extension',
  ],
} as const;

export const organizationAccessControl = createAccessControl(
  organizationStatements,
);

/**
 * The role permissions, identical to the ones the API registers.
 *
 * `owner` keeps only Better Auth's built-in organization permissions on
 * purpose. Members carry it next to a domain role (`owner,CONTRACTOR`), and a
 * request is authorized when any of the member's roles allows it, so adding
 * domain permissions to `owner` would erase the domain role boundaries.
 */
export const organizationRoles = {
  ...defaultRoles,
  SUPERADMIN: organizationAccessControl.newRole({
    organization: ['create', 'read', 'update', 'delete'],
    member: ['create', 'update', 'delete'],
    invitation: ['create', 'cancel'],
    team: ['create', 'update', 'delete'],
    ac: ['create', 'read', 'update', 'delete'],
    workspace: ['admin'],
    user: ['create', 'read', 'update', 'deactivate'],
    category: ['create', 'read', 'update', 'deactivate'],
    project: ['create', 'read', 'update', 'delete'],
  }),
  INITIATOR: organizationAccessControl.newRole({
    workspace: ['client'],
    finding: ['create', 'read', 'update', 'submit', 'verify', 'review-extension'],
  }),
  APPROVER: organizationAccessControl.newRole({
    workspace: ['client'],
    finding: ['create', 'read', 'update', 'submit', 'approve', 'review-extension'],
  }),
  CONTRACTOR: organizationAccessControl.newRole({
    workspace: ['contractor'],
    finding: ['read', 'respond', 'request-extension'],
  }),
};

export type PermissionResource = keyof typeof organizationStatements;

/**
 * A permission request, in the shape Better Auth's access plugin expects.
 *
 * A resource may ask for several actions. A plain list demands every one of
 * them; the `OR` connector accepts a member that holds at least one of them.
 */
export type PermissionRequest =
  | string[]
  | { actions: string[]; connector: 'AND' | 'OR' };

/** A permission request, in the shape Better Auth's access plugin expects. */
export type AppPermissions = Partial<
  Record<PermissionResource, PermissionRequest>
>;

/** The persona entry points a role can land on. */
export type Workspace = 'admin' | 'client' | 'contractor';

/**
 * The permissions the UI checks. Routes and actions name a capability instead
 * of listing roles, so a change to the role model only touches this file and
 * its backend counterpart.
 */
export const PERMISSIONS = {
  /** Super Admin entry point: platform users, organizations and reference data. */
  adminWorkspace: { workspace: ['admin'] },
  /** Initiator and Approver entry point: operational finding management. */
  clientWorkspace: { workspace: ['client'] },
  /** Contractor entry point: the assigned findings and their responses. */
  contractorWorkspace: { workspace: ['contractor'] },
  /**
   * Any entry point of the platform.
   *
   * The Super Admin application hosts the three personas, so a screen that
   * belongs to the member itself, such as the profile, is opened by whichever
   * workspace the member belongs to.
   */
  anyWorkspace: {
    workspace: {
      actions: ['admin', 'client', 'contractor'],
      connector: 'OR',
    },
  },

  manageUsers: { user: ['create', 'read', 'update', 'deactivate'] },
  manageOrganizations: { organization: ['create', 'read', 'update', 'delete'] },
  manageCategories: { category: ['create', 'read', 'update', 'deactivate'] },
  manageProjects: { project: ['create', 'read', 'update', 'delete'] },
  manageInvitations: { invitation: ['create', 'cancel'] },

  createFinding: { finding: ['create'] },
  editFinding: { finding: ['update'] },
  submitFinding: { finding: ['submit'] },
  approveFinding: { finding: ['approve'] },
  verifyFinding: { finding: ['verify'] },
  respondToFinding: { finding: ['respond'] },
  requestExtension: { finding: ['request-extension'] },
  reviewExtension: { finding: ['review-extension'] },
} as const satisfies Record<string, AppPermissions>;
