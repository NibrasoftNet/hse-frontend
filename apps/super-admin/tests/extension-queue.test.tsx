import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFinding } from './fixtures';

const useFindingsList = vi.fn();
const decideExtension = vi.fn();

vi.mock('@workspace/hse', async () => {
  const actual = await vi.importActual<typeof import('@workspace/hse')>(
    '@workspace/hse',
  );

  return {
    ...actual,
    useFindingsList: (params: unknown) => useFindingsList(params),
    useFindingActions: () => ({
      decideExtension: { mutateAsync: decideExtension, isPending: false },
    }),
  };
});

vi.mock('@workspace/hse/auth-context', () => ({
  useAuth: () => ({
    session: {
      user: { id: 'user-1', name: 'Frontend Issuer' },
      session: { activeOrganizationId: 'org-1' },
    },
    role: 'APPROVER',
    roleResolved: true,
    organizations: [],
    setActiveOrganization: vi.fn(),
    signOut: vi.fn(),
    isLoading: false,
  }),
  dashboardPath: (role?: string) => `/dashboard/${role ?? 'admin'}`,
}));

/** A finding with one extension request in the given state. */
function findingWithRequest(
  requestStatus: 'PENDING' | 'APPROVED' | 'REJECTED',
) {
  return buildFinding({
    id: `finding-${requestStatus}`,
    recordNumber: `HSE-FR-0000${requestStatus === 'PENDING' ? 1 : 2}`,
    status: 'AWAITING_RESPONSE',
    targetDateTime: '2026-12-15T06:00:00.000Z',
    targetHistory: [
      {
        id: `target-${requestStatus}`,
        requestNumber: 1,
        status: requestStatus,
        oldTargetDateTime: '2026-12-15T06:00:00.000Z',
        newTargetDateTime: '2026-12-22T06:00:00.000Z',
        reason: 'The spare part is on a three week lead time.',
        decisionComment:
          requestStatus === 'PENDING'
            ? null
            : 'Approved, the delivery date is confirmed.',
        requestedBy: { name: 'Contractor Supervisor' },
        decidedBy:
          requestStatus === 'PENDING'
            ? null
            : { name: 'A. Approver' },
        decidedAt:
          requestStatus === 'PENDING'
            ? null
            : '2026-12-03T06:00:00.000Z',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ],
  });
}

async function renderQueue() {
  const { default: ExtensionQueuePage } = await import(
    '../app/dashboard/queues/extensions/page'
  );

  return render(<ExtensionQueuePage />);
}

describe('Extension queue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useFindingsList.mockReturnValue({
      data: {
        data: [findingWithRequest('PENDING'), findingWithRequest('APPROVED')],
      },
      isLoading: false,
      error: null,
    });
  });

  it('collects the pending requests and keeps the decided ones apart', async () => {
    await renderQueue();

    await waitFor(() => {
      expect(
        screen.getByText('HSE-FR-00001'),
      ).toBeInTheDocument();
    });

    // The decided request waits on the second tab.
    expect(screen.queryByText('HSE-FR-00002')).not.toBeInTheDocument();

    await userEvent.setup().click(
      screen.getByRole('tab', { name: /Reviewed/ }),
    );

    expect(screen.getByText('HSE-FR-00002')).toBeInTheDocument();
    expect(screen.queryByText('HSE-FR-00001')).not.toBeInTheDocument();
  });

  it('shows extension requests only for findings raised by the signed-in Issuer', async () => {
    useFindingsList.mockReturnValueOnce({
      data: {
        data: [
          findingWithRequest('PENDING'),
          {
            ...findingWithRequest('PENDING'),
            id: 'finding-raised-by-another-user',
            recordNumber: 'HSE-FR-00999',
            observerId: 'another-issuer',
          },
        ],
      },
      isLoading: false,
      error: null,
    });

    await renderQueue();

    expect(await screen.findByText('HSE-FR-00001')).toBeInTheDocument();
    expect(screen.queryByText('HSE-FR-00999')).not.toBeInTheDocument();
  });

  it('shows the current and the proposed target before the decision', async () => {
    const user = userEvent.setup();
    await renderQueue();

    await user.click(
      await screen.findByRole('button', { name: /Review request 1/ }),
    );

    expect(screen.getByText('15 Dec 2026, 09:00')).toBeInTheDocument();
    expect(screen.getByText('22 Dec 2026, 09:00')).toBeInTheDocument();
    expect(
      screen.getByText('The spare part is on a three week lead time.'),
    ).toBeInTheDocument();
  });

  it('records the decision with its mandatory comment', async () => {
    const user = userEvent.setup();
    decideExtension.mockResolvedValue(undefined);
    await renderQueue();

    await user.click(
      await screen.findByRole('button', { name: /Review request 1/ }),
    );

    const approve = screen.getByRole('button', { name: /Approve extension/ });
    expect(approve).toBeDisabled();

    await user.type(
      screen.getByLabelText('Decision comment (mandatory)'),
      'Approved, the delivery date is confirmed.',
    );

    expect(approve).toBeEnabled();
    await user.click(approve);

    await waitFor(() => {
      expect(decideExtension).toHaveBeenCalledTimes(1);
    });

    expect(decideExtension.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        approved: true,
        comment: 'Approved, the delivery date is confirmed.',
      }),
    );
  });
});
