import { describe, expect, it } from 'vitest';
import {
  roleHasPermission,
  workspaceForRole,
} from '@workspace/hse/auth-client';
import { dashboardPath } from '@workspace/hse/auth-context';
import { PERMISSIONS } from '@workspace/hse/permissions';

/**
 * The authorization rules are evaluated by Better Auth's organization plugin.
 * These cases pin the role/permission mapping, including the comma-separated
 * role lists the API returns for organization owners.
 */
describe('roleHasPermission', () => {
  it('grants the Super Admin the administrative functions only', () => {
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.adminWorkspace),
    ).toBe(true);
    expect(roleHasPermission('SUPERADMIN', PERMISSIONS.manageUsers)).toBe(true);
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.manageCategories),
    ).toBe(true);
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.manageInvitations),
    ).toBe(true);
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.manageProjects),
    ).toBe(true);
  });

  it('grants no operational finding access to the Super Admin', () => {
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.clientWorkspace),
    ).toBe(false);
    expect(roleHasPermission('SUPERADMIN', PERMISSIONS.createFinding)).toBe(
      false,
    );
    expect(roleHasPermission('SUPERADMIN', PERMISSIONS.approveFinding)).toBe(
      false,
    );
    expect(roleHasPermission('SUPERADMIN', PERMISSIONS.verifyFinding)).toBe(
      false,
    );
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.respondToFinding),
    ).toBe(false);
  });

  it('separates the Initiator and the Approver capabilities', () => {
    expect(roleHasPermission('INITIATOR', PERMISSIONS.createFinding)).toBe(true);
    expect(roleHasPermission('INITIATOR', PERMISSIONS.verifyFinding)).toBe(true);
    expect(roleHasPermission('INITIATOR', PERMISSIONS.reviewExtension)).toBe(
      true,
    );
    expect(roleHasPermission('INITIATOR', PERMISSIONS.approveFinding)).toBe(
      false,
    );

    expect(roleHasPermission('APPROVER', PERMISSIONS.approveFinding)).toBe(true);
    expect(roleHasPermission('APPROVER', PERMISSIONS.reviewExtension)).toBe(
      true,
    );
    expect(roleHasPermission('APPROVER', PERMISSIONS.createFinding)).toBe(true);
    expect(roleHasPermission('APPROVER', PERMISSIONS.verifyFinding)).toBe(false);

    expect(roleHasPermission('INITIATOR', PERMISSIONS.clientWorkspace)).toBe(
      true,
    );
    expect(roleHasPermission('APPROVER', PERMISSIONS.clientWorkspace)).toBe(
      true,
    );
  });

  it('scopes the Contractor to its own workspace and responses', () => {
    expect(
      roleHasPermission('CONTRACTOR', PERMISSIONS.contractorWorkspace),
    ).toBe(true);
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.respondToFinding)).toBe(
      true,
    );
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.requestExtension)).toBe(
      true,
    );
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.clientWorkspace)).toBe(
      false,
    );
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.createFinding)).toBe(
      false,
    );
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.approveFinding)).toBe(
      false,
    );
    expect(roleHasPermission('CONTRACTOR', PERMISSIONS.manageUsers)).toBe(false);
  });

  it('reads the comma-separated role list of an organization owner', () => {
    expect(
      roleHasPermission('owner,SUPERADMIN', PERMISSIONS.adminWorkspace),
    ).toBe(true);
    expect(
      roleHasPermission('owner,SUPERADMIN', PERMISSIONS.createFinding),
    ).toBe(false);
    expect(
      roleHasPermission('owner,CONTRACTOR', PERMISSIONS.contractorWorkspace),
    ).toBe(true);
    expect(
      roleHasPermission('owner,CONTRACTOR', PERMISSIONS.clientWorkspace),
    ).toBe(false);
    // The built-in owner role carries no domain permission of its own.
    expect(roleHasPermission('owner', PERMISSIONS.adminWorkspace)).toBe(false);
    expect(roleHasPermission('owner', PERMISSIONS.clientWorkspace)).toBe(false);
  });

  it('denies everything while the member role is unknown', () => {
    expect(roleHasPermission(undefined, PERMISSIONS.adminWorkspace)).toBe(false);
    expect(roleHasPermission('', PERMISSIONS.clientWorkspace)).toBe(false);
  });

  it('opens the profile of the member in every workspace', () => {
    expect(
      roleHasPermission('SUPERADMIN', PERMISSIONS.anyWorkspace),
    ).toBe(true);
    expect(
      roleHasPermission('INITIATOR', PERMISSIONS.anyWorkspace),
    ).toBe(true);
    expect(
      roleHasPermission('APPROVER', PERMISSIONS.anyWorkspace),
    ).toBe(true);
    expect(
      roleHasPermission('CONTRACTOR', PERMISSIONS.anyWorkspace),
    ).toBe(true);
    expect(roleHasPermission('owner', PERMISSIONS.anyWorkspace)).toBe(false);
    expect(roleHasPermission(undefined, PERMISSIONS.anyWorkspace)).toBe(false);
  });
});

describe('workspace landing page', () => {
  it('sends each persona to its own dashboard', () => {
    expect(workspaceForRole('SUPERADMIN')).toBe('admin');
    expect(workspaceForRole('INITIATOR')).toBe('client');
    expect(workspaceForRole('APPROVER')).toBe('client');
    expect(workspaceForRole('CONTRACTOR')).toBe('contractor');
    expect(workspaceForRole(undefined)).toBeUndefined();
  });

  it('resolves the Super Admin landing page from an owner role list', () => {
    // This used to fall through to /dashboard/client, which refused the
    // member and redirected back to /dashboard: an endless cycle.
    expect(dashboardPath('owner,SUPERADMIN')).toBe('/dashboard/admin');
    expect(dashboardPath('owner,CONTRACTOR')).toBe('/dashboard/contractor');
    expect(dashboardPath('APPROVER')).toBe('/dashboard/client');
  });
});
