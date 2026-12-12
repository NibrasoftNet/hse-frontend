import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FlowTracePanel } from '@workspace/ui/components/finding/flow-trace-panel';
import { buildEvent, buildFinding } from './fixtures';

describe('FlowTracePanel', () => {
  it('combines the lifecycle deviations in the flow badge', () => {
    render(
      <FlowTracePanel
        finding={buildFinding({
          workflowEvents: [
            buildEvent(),
            buildEvent({
              id: 'event-2',
              action: 'RETURN',
              toStatus: 'RETURNED',
              createdAt: '2026-12-02T06:00:00.000Z',
            }),
            buildEvent({
              id: 'event-3',
              action: 'EXTENSION_APPROVED',
              toStatus: 'EXTENDED',
              createdAt: '2026-12-03T06:00:00.000Z',
            }),
          ],
        })}
      />,
    );

    expect(screen.getByText('Returned (1) → Extended (1)')).toBeInTheDocument();
  });

  it('reports a straightforward record', () => {
    render(
      <FlowTracePanel
        finding={buildFinding({
          workflowEvents: [buildEvent()],
        })}
      />,
    );

    expect(screen.getByText('Straightforward')).toBeInTheDocument();
  });

  it('traces the transitions and the target changes in order', () => {
    render(
      <FlowTracePanel
        finding={buildFinding({
          workflowEvents: [
            buildEvent(),
            buildEvent({
              id: 'event-2',
              action: 'RETURN',
              fromStatus: 'SUBMITTED',
              toStatus: 'RETURNED',
              comment: 'Please add the photograph.',
              createdAt: '2026-12-02T06:00:00.000Z',
            }),
          ],
          targetHistory: [
            {
              id: 'target-1',
              requestNumber: 1,
              status: 'APPROVED',
              oldTargetDateTime: '2026-12-15T06:00:00.000Z',
              newTargetDateTime: '2026-12-22T06:00:00.000Z',
              reason: 'Waiting for the spare part.',
              decisionComment: 'Approved.',
              requestedBy: { name: 'Contractor Supervisor' },
              decidedBy: { name: 'A. Approver' },
              decidedAt: '2026-12-03T06:00:00.000Z',
              createdAt: '2026-12-02T10:00:00.000Z',
            },
          ],
        })}
      />,
    );

    const trace = screen.getByRole('list', { name: 'Flow trace' });
    const entries = within(trace)
      .getAllByRole('listitem')
      .map((item) => item.textContent);

    expect(entries).toHaveLength(3);
    expect(entries[0]).toContain('Pending Approval');
    expect(entries[1]).toContain('Returned to Initiator');
    expect(entries[2]).toContain('Target moved to');
  });

  it('says when nothing has been recorded yet', () => {
    render(<FlowTracePanel finding={buildFinding()} />);

    expect(
      screen.getByText('No lifecycle event has been recorded for this finding yet.'),
    ).toBeInTheDocument();
  });
});
