import { render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFinding } from './fixtures';
import { findingsListQuery } from '../../../packages/hse/src/findings/findings-service';

const mocks = vi.hoisted(() => ({
  useFindingsList: vi.fn(),
  useFindingActions: vi.fn(),
  role: 'INITIATOR' as string,
  userId: 'issuer-1' as string,
}));

const mutation = () => ({
  isPending: false,
  error: null,
  mutateAsync: vi.fn().mockResolvedValue(undefined),
});

const actions = {
  approve: mutation(),
  close: mutation(),
  decideExtension: mutation(),
  reject: mutation(),
  requestExtension: mutation(),
  returnToInitiator: mutation(),
  returnToContractor: mutation(),
};

vi.mock('@workspace/hse', async () => {
  const actual = await vi.importActual<typeof import('@workspace/hse')>(
    '@workspace/hse',
  );
  return {
    ...actual,
    useFindingsList: (params: unknown) => mocks.useFindingsList(params),
    useFindingActions: () => actions,
  };
});

vi.mock('@workspace/hse/use-findings', async () => {
  const actual = await vi.importActual<
    typeof import('@workspace/hse/use-findings')
  >('@workspace/hse/use-findings');
  return {
    ...actual,
    useFindingsList: (params: unknown) => mocks.useFindingsList(params),
  };
});

vi.mock('@workspace/hse/auth-context', () => ({
  useAuth: () => ({
    session: { user: { id: mocks.userId }, session: { activeOrganizationId: 'org-1' } },
    role: mocks.role,
    roleResolved: true,
    organizations: [],
    setActiveOrganization: vi.fn(),
    signOut: vi.fn(),
    isLoading: false,
  }),
}));

const pageData = (page: number) => ({
  data: [buildFinding({ status: 'AWAITING_RESPONSE' })],
  meta: {
    totalItems: 60,
    currentPage: page,
    totalPages: 3,
    itemsPerPage: 25,
    count: 25,
  },
});

function queryCalls() {
  return mocks.useFindingsList.mock.calls.map(([query]) => query as Record<string, unknown>);
}

async function renderPaginatedPage(
  load: () => Promise<{ default: () => ReactElement }>,
  tabLabel: string,
  expectedFilter: Record<string, unknown>,
) {
  const user = userEvent.setup();
  const { default: Page } = await load();
  const view = render(<Page />);

  await waitFor(() => {
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, limit: 25, ...expectedFilter }),
    );
  });
  expect(screen.getByText('Showing 1–25 of 60 findings')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Go to next page' }));
  await waitFor(() => {
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 2, limit: 25, ...expectedFilter }),
    );
  });

  await user.click(screen.getByRole('tab', { name: new RegExp(tabLabel) }));
  await waitFor(() => {
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, limit: 25 }),
    );
  });

  view.unmount();
}

describe('work queue pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.role = 'INITIATOR';
    mocks.userId = 'issuer-1';
    mocks.useFindingsList.mockImplementation((params: { page?: number }) => ({
      data: pageData(params.page ?? 1),
      isLoading: false,
      error: null,
    }));
    mocks.useFindingActions.mockReturnValue(actions);
  });

  it('encodes the Issuer scope as an API observer filter with the page query', () => {
    expect(
      findingsListQuery({
        page: 2,
        limit: 25,
        status: ['AWAITING_RESPONSE', 'VERIFIED_RETURNED', 'EXTENDED'],
        observerId: 'issuer-1',
      }),
    ).toEqual(
      expect.objectContaining({
        page: 2,
        limit: 25,
        'filter.status': [
          '$in:AWAITING_RESPONSE,VERIFIED_RETURNED,EXTENDED',
        ],
        'filter.observerId': ['issuer-1'],
      }),
    );
  });

  it('keeps the client queue filter and issuer scope across pages', async () => {
    const user = userEvent.setup();
    const { default: ClientQueues } = await import(
      '../../client/app/[clientId]/queues/page'
    );
    const view = render(<ClientQueues />);

    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 25,
          status: ['DRAFT'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 2,
          limit: 25,
          status: ['DRAFT'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(screen.getByRole('tab', { name: 'Returned to Me' }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 25,
          status: ['RETURNED'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 2,
          limit: 25,
          status: ['RETURNED'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(
      screen.getByRole('tab', { name: 'Awaiting My Verification' }),
    );
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 25,
          status: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 2,
          status: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'],
          observerId: 'issuer-1',
        }),
      );
    });

    await user.click(screen.getByRole('tab', { name: /Extension Requests/ }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({
          page: 1,
          limit: 25,
          observerId: 'issuer-1',
          status: ['AWAITING_RESPONSE', 'VERIFIED_RETURNED', 'EXTENDED'],
        }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => {
      expect(queryCalls().at(-1)).toEqual(
        expect.objectContaining({ page: 2, observerId: 'issuer-1' }),
      );
    });

    view.unmount();
  });

  it('keeps the contractor queues paginated and changes the state filter by tab', async () => {
    mocks.role = 'CONTRACTOR';
    await renderPaginatedPage(
      () => import('../../contractor/app/[contractorId]/queues/page'),
      'Returned to Contractor',
      { status: ['AWAITING_RESPONSE'] },
    );
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, status: ['VERIFIED_RETURNED'] }),
    );
  });

  it('keeps the approval queue filter when changing pages and tabs', async () => {
    mocks.role = 'APPROVER';
    await renderPaginatedPage(
      () => import('../app/dashboard/queues/approval/page'),
      'Returned',
      { status: ['SUBMITTED'] },
    );
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, status: ['RETURNED'] }),
    );
  });

  it('keeps extension review pages scoped to the original Issuer', async () => {
    await renderPaginatedPage(
      () => import('../app/dashboard/queues/extensions/page'),
      'Reviewed',
      {
        status: ['AWAITING_RESPONSE', 'VERIFIED_RETURNED', 'EXTENDED'],
        observerId: 'issuer-1',
      },
    );
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, observerId: 'issuer-1' }),
    );
  });

  it('keeps the internal contractor queue within the active queue filter', async () => {
    mocks.role = 'CONTRACTOR';
    await renderPaginatedPage(
      () => import('../app/dashboard/queues/contractor/page'),
      'Returned to Contractor',
      { status: ['AWAITING_RESPONSE'] },
    );
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, status: ['VERIFIED_RETURNED'] }),
    );
  });

  it('keeps the verification queue filter when changing pages and tabs', async () => {
    await renderPaginatedPage(
      () => import('../app/dashboard/queues/verification/page'),
      'Returned to Contractor',
      { status: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'] },
    );
    expect(queryCalls().at(-1)).toEqual(
      expect.objectContaining({ page: 1, status: ['VERIFIED_RETURNED'] }),
    );
  });
});
