import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ResponseRevisions } from '@workspace/ui/components/finding/response-revisions';
import { buildResponseAttachment, buildRevision } from './fixtures';

describe('ResponseRevisions', () => {
  it('says when no response has been submitted yet', () => {
    render(
      <ResponseRevisions
        revisions={[]}
        attachments={[]}
        onDownload={vi.fn()}
      />,
    );

    expect(
      screen.getByText('No response has been submitted for this finding yet.'),
    ).toBeInTheDocument();
  });

  it('numbers the revisions and marks the one that follows a return', () => {
    render(
      <ResponseRevisions
        revisions={[
          buildRevision({ id: 'revision-1', revisionNumber: 1 }),
          buildRevision({
            id: 'revision-2',
            cycleNumber: 2,
            revisionNumber: 2,
            submittedAt: '2026-12-08T07:00:00.000Z',
          }),
        ]}
        attachments={[]}
        onDownload={vi.fn()}
      />,
    );

    expect(screen.getByText('Response revision 1')).toBeInTheDocument();
    expect(screen.getByText('Response revision 2')).toBeInTheDocument();
    expect(
      screen.getByText(/this revision follows a returned response/i),
    ).toBeInTheDocument();
  });

  it('falls back to the position of the revision when the number is missing', () => {
    render(
      <ResponseRevisions
        revisions={[
          buildRevision({ id: 'revision-1', revisionNumber: undefined }),
        ]}
        attachments={[]}
        onDownload={vi.fn()}
      />,
    );

    expect(screen.getByText('Response revision 1')).toBeInTheDocument();
  });

  it('marks the investigation report separately from the general evidence', () => {
    render(
      <ResponseRevisions
        revisions={[
          buildRevision({
            id: 'revision-1',
            investigationReportFileId: 'file-3',
          }),
        ]}
        attachments={[
          buildResponseAttachment({
            id: 'response-attachment-1',
            lifecycleId: 'revision-1',
            purpose: 'INVESTIGATION_REPORT',
            file: {
              id: 'file-3',
              mimeType: 'application/pdf',
              originalName: 'investigation-report.pdf',
              size: 1024,
            },
          }),
        ]}
        onDownload={vi.fn()}
      />,
    );

    expect(screen.getByText('Investigation report attached')).toBeInTheDocument();
    expect(screen.getByText('Investigation report')).toBeInTheDocument();
    expect(screen.getByText('investigation-report.pdf')).toBeInTheDocument();
  });

  it('keeps the evidence of every revision with its own submission', () => {
    render(
      <ResponseRevisions
        revisions={[
          buildRevision({ id: 'revision-1', revisionNumber: 1 }),
          buildRevision({ id: 'revision-2', cycleNumber: 2, revisionNumber: 2 }),
        ]}
        attachments={[
          buildResponseAttachment({
            id: 'response-attachment-1',
            lifecycleId: 'revision-1',
            file: {
              id: 'file-2',
              mimeType: 'image/png',
              originalName: 'original.png',
              size: 4096,
            },
          }),
          buildResponseAttachment({
            id: 'response-attachment-2',
            lifecycleId: 'revision-2',
            file: {
              id: 'file-4',
              mimeType: 'image/png',
              originalName: 'revised.png',
              size: 8192,
            },
          }),
        ]}
        onDownload={vi.fn()}
      />,
    );

    const first = screen.getByRole('list', { name: 'Evidence of revision 1' });
    expect(within(first).getByText('original.png')).toBeInTheDocument();
    expect(within(first).queryByText('revised.png')).not.toBeInTheDocument();

    const second = screen.getByRole('list', { name: 'Evidence of revision 2' });
    expect(within(second).getByText('revised.png')).toBeInTheDocument();
    expect(within(second).queryByText('original.png')).not.toBeInTheDocument();
  });

  it('shows the corrective and preventive actions with the completion time', () => {
    render(
      <ResponseRevisions
        revisions={[buildRevision()]}
        attachments={[]}
        onDownload={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Guardrail installed on the platform.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Weekly scaffold inspection added to the plan.'),
    ).toBeInTheDocument();
    expect(screen.getByText('04 Dec 2026, 09:00')).toBeInTheDocument();
  });

  it('reports an inaccessible download instead of failing silently', async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn().mockRejectedValue(new Error('Not allowed.'));

    render(
      <ResponseRevisions
        revisions={[buildRevision()]}
        attachments={[buildResponseAttachment()]}
        onDownload={onDownload}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Download' }));

    expect(
      await screen.findByText('The file could not be downloaded.'),
    ).toBeInTheDocument();
  });
});
