import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FindingDetails } from '@workspace/ui/components/finding/finding-details';
import { buildFinding, buildEvent } from './fixtures';

describe('FindingDetails', () => {
  it('shows the general information with the status label and the assignment', () => {
    render(<FindingDetails finding={buildFinding()} />);

    expect(screen.getByText('Pending Approval')).toBeInTheDocument();
    expect(screen.getByText('Assigned to a contractor')).toBeInTheDocument();
    expect(screen.getByText('CCC')).toBeInTheDocument();
    expect(screen.getByText('HSE-FR-00001')).toBeInTheDocument();
    expect(screen.getByText('Days open: 6')).toBeInTheDocument();
  });

  it('offers every section of the record as a tab', async () => {
    const user = userEvent.setup();
    render(<FindingDetails finding={buildFinding()} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'General Information',
      'Observation Details',
      'Attachments and Evidence',
      'Corrective and Preventive Actions',
      'Closing Information',
      'Comments and Discussion',
      'Workflow History',
    ]);

    await user.click(screen.getByRole('tab', { name: 'Observation Details' }));
    expect(
      within(screen.getByRole('tabpanel')).getByText('Working at Height'),
    ).toBeInTheDocument();
  });

  it('keeps the original observation read-only for a contractor', async () => {
    const user = userEvent.setup();
    render(<FindingDetails finding={buildFinding()} readOnlyObservation />);

    await user.click(screen.getByRole('tab', { name: 'Observation Details' }));

    expect(
      screen.getByText(
        'The original observation is read-only for the assigned contractor.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the closure information only for a closed finding', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FindingDetails finding={buildFinding()} />);

    await user.click(screen.getByRole('tab', { name: 'Closing Information' }));
    expect(
      screen.getByText('This finding is not closed yet.'),
    ).toBeInTheDocument();

    rerender(
      <FindingDetails
        finding={buildFinding({
          status: 'CLOSED',
          closedAt: '2026-12-10T06:00:00.000Z',
        })}
      />,
    );
    await user.click(screen.getByRole('tab', { name: 'Closing Information' }));
    expect(screen.getByText('Final status')).toBeInTheDocument();
  });

  it('adds a comment only when the reader is allowed to', async () => {
    const user = userEvent.setup();
    const onAddComment = vi.fn();
    const onCommentChange = vi.fn();

    const { rerender } = render(<FindingDetails finding={buildFinding()} />);
    expect(screen.queryByLabelText('Add a comment')).not.toBeInTheDocument();

    rerender(
      <FindingDetails
        finding={buildFinding({
          comments: [
            {
              id: 'comment-1',
              comment: 'Please confirm the barrier.',
              authorId: 'user-2',
              createdAt: '2026-12-02T06:00:00.000Z',
              author: { id: 'user-2', name: 'Reviewer' },
            },
          ],
        })}
        comment=""
        onCommentChange={onCommentChange}
        onAddComment={onAddComment}
      />,
    );

    await user.click(
      screen.getByRole('tab', { name: 'Comments and Discussion' }),
    );

    expect(screen.getByLabelText('Add a comment')).toBeInTheDocument();
    expect(
      within(screen.getByRole('tabpanel')).getByText(
        'Please confirm the barrier.',
      ),
    ).toBeInTheDocument();
  });

  it('lists the workflow history with the actor and the timestamp', async () => {
    const user = userEvent.setup();
    render(
      <FindingDetails
        finding={buildFinding({
          workflowEvents: [
            buildEvent(),
            buildEvent({
              id: 'event-2',
              action: 'APPROVE',
              fromStatus: 'SUBMITTED',
              toStatus: 'APPROVED',
              createdAt: '2026-12-02T06:00:00.000Z',
            }),
          ],
        })}
      />,
    );

    await user.click(screen.getByRole('tab', { name: 'Workflow History' }));

    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByText(/SUBMIT/)).toBeInTheDocument();
    expect(within(panel).getByText(/APPROVE/)).toBeInTheDocument();
  });

  it('renders the evidence and the response bodies supplied by the host', async () => {
    const user = userEvent.setup();
    render(
      <FindingDetails
        finding={buildFinding()}
        renderEvidence={() => <p>Evidence body</p>}
        renderResponses={() => <p>Response body</p>}
        renderFlowTrace={() => <p>Flow trace body</p>}
      />,
    );

    await user.click(
      screen.getByRole('tab', { name: 'Attachments and Evidence' }),
    );
    expect(screen.getByText('Evidence body')).toBeInTheDocument();

    await user.click(
      screen.getByRole('tab', { name: 'Corrective and Preventive Actions' }),
    );
    expect(screen.getByText('Response body')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Workflow History' }));
    expect(screen.getByText('Flow trace body')).toBeInTheDocument();
  });
});
