import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TargetHistoryCard } from '@workspace/ui/components/finding/target-history';

type EntryOverrides = {
  id: string;
  requestNumber: number;
  status: string;
  oldTargetDateTime: string;
  newTargetDateTime: string;
  reason: string;
  decisionComment?: string | null;
  requestedBy?: { name?: string } | null;
  decidedBy?: { name?: string } | null;
  decidedAt?: string | null;
  createdAt: string;
};

function entry(overrides: Partial<EntryOverrides> = {}): EntryOverrides {
  return {
    id: 'target-1',
    requestNumber: 1,
    status: 'PENDING',
    oldTargetDateTime: '2026-12-15T06:00:00.000Z',
    newTargetDateTime: '2026-12-22T06:00:00.000Z',
    reason: 'The spare part is on a three week lead time.',
    decisionComment: null,
    requestedBy: { name: 'Contractor Supervisor' },
    decidedBy: null,
    decidedAt: null,
    createdAt: '2026-12-02T10:00:00.000Z',
    ...overrides,
  };
}

/** The target history list of the card. */
function history() {
  return screen.getByRole('list', { name: 'Target date history' });
}

describe('TargetHistoryCard', () => {
  it('says when no extension request was raised', () => {
    render(<TargetHistoryCard entries={[]} />);

    expect(
      screen.getByText('No extension request has been raised for this finding.'),
    ).toBeInTheDocument();
  });

  it('keeps the current target while the request waits for a decision', () => {
    render(<TargetHistoryCard entries={[entry()]} />);

    const list = history();
    expect(within(list).getByText(/Previous target:/)).toBeVisible();
    expect(within(list).getByText(/Requested target:/)).toBeVisible();

    // The resulting target of a pending request is still the old one.
    const resulting = within(list).getByText(/Resulting target:/);
    expect(resulting.textContent).toContain('15 Dec 2026, 09:00');
    expect(resulting.textContent).not.toContain('22 Dec 2026, 09:00');
  });

  it('moves the resulting target when the request was approved', () => {
    render(
      <TargetHistoryCard
        entries={[
          entry({
            status: 'APPROVED',
            decisionComment: 'Approved, the delivery date is confirmed.',
            decidedBy: { name: 'A. Approver' },
            decidedAt: '2026-12-03T06:00:00.000Z',
          }),
        ]}
      />,
    );

    const list = history();

    // The resulting target is the proposed one.
    const resulting = within(list).getByText(/Resulting target:/);
    expect(resulting.textContent).toContain('22 Dec 2026, 09:00');

    const decision = within(list).getByText(/Decision:/);
    expect(decision.textContent).toContain(
      'Approved, the delivery date is confirmed.',
    );
    expect(within(list).getByText(/decided by A\. Approver/)).toBeVisible();
  });

  it('keeps the current target when the request was rejected', () => {
    render(
      <TargetHistoryCard
        entries={[
          entry({
            status: 'REJECTED',
            decisionComment: 'The date is not justified by the work plan.',
            decidedBy: { name: 'A. Approver' },
            decidedAt: '2026-12-03T06:00:00.000Z',
          }),
        ]}
      />,
    );

    const list = history();

    // The resulting target of a rejected request is still the old one.
    const resulting = within(list).getByText(/Resulting target:/);
    expect(resulting.textContent).toContain('15 Dec 2026, 09:00');
    expect(resulting.textContent).not.toContain('22 Dec 2026, 09:00');

    const decision = within(list).getByText(/Decision:/);
    expect(decision.textContent).toContain(
      'The date is not justified by the work plan.',
    );
  });

  it('shows every request of the finding with its own number', () => {
    render(
      <TargetHistoryCard
        entries={[
          entry(),
          entry({
            id: 'target-2',
            requestNumber: 2,
            status: 'REJECTED',
            oldTargetDateTime: '2026-12-15T06:00:00.000Z',
            newTargetDateTime: '2026-12-29T06:00:00.000Z',
          }),
        ]}
      />,
    );

    const list = history();
    expect(within(list).getByText('Request 1 · PENDING')).toBeVisible();
    expect(within(list).getByText('Request 2 · REJECTED')).toBeVisible();
  });
});
