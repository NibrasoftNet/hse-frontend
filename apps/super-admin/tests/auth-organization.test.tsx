import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  activeOrganizationId: 'stale-org' as string | undefined,
  roleOrganizationIds: [] as Array<string | undefined>,
  roleError: null as unknown,
  setActiveOrganization: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>();
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
  };
});

vi.mock('../../../packages/hse/src/auth/auth-service', () => ({
  useAcceptInvitationMutation: () => ({ isPending: false }),
  useActiveMemberRoleQuery: (organizationId?: string) => {
    mocks.roleOrganizationIds.push(organizationId);
    return {
      data: undefined,
      error: mocks.roleError,
      isError: Boolean(mocks.roleError),
      isFetched: Boolean(mocks.roleError),
    };
  },
  useOrganizationsQuery: () => ({
    data: [{ id: 'qafco-org', name: 'QAFCO' }],
    error: null,
    isSuccess: true,
  }),
  useSessionQuery: () => ({
    data: {
      user: { id: 'super-admin-1' },
      session: { activeOrganizationId: mocks.activeOrganizationId },
    },
    error: null,
    isLoading: false,
  }),
  useSetActiveOrganizationMutation: () => ({
    error: null,
    isPending: false,
    mutateAsync: mocks.setActiveOrganization,
  }),
  useSignInMutation: () => ({ error: null, isPending: false }),
  useSignOutMutation: () => ({ isPending: false }),
}));

import { AuthProvider } from '../../../packages/hse/src/auth/auth-context';

describe('AuthProvider organization context', () => {
  beforeEach(() => {
    mocks.roleOrganizationIds.length = 0;
    mocks.activeOrganizationId = 'stale-org';
    mocks.roleError = null;
    mocks.setActiveOrganization.mockClear();
    mocks.invalidateQueries.mockClear();
  });

  it('replaces a stale active organization with a current membership', async () => {
    render(
      <AuthProvider>
        <div />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(mocks.setActiveOrganization).toHaveBeenCalledWith({
        body: { organizationId: 'qafco-org' },
      });
    });
    expect(mocks.roleOrganizationIds).not.toContain('stale-org');
  });

  it('reselects a current membership when the role endpoint says none is active', async () => {
    mocks.activeOrganizationId = 'qafco-org';
    mocks.roleError = {
      body: { message: { errors: { code: 'NO_ACTIVE_ORGANIZATION' } } },
      status: 400,
    };

    render(
      <AuthProvider>
        <div />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(mocks.setActiveOrganization).toHaveBeenCalledWith({
        body: { organizationId: 'qafco-org' },
      });
    });
  });
});
