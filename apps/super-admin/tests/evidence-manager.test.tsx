import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EvidenceManager } from '@workspace/ui/components/finding/evidence-manager';
import { buildAttachment } from './fixtures';

function makeFile(name = 'photo.png', type = 'image/png') {
  return new File(['binary'], name, { type });
}

describe('EvidenceManager', () => {
  it('reports the progress of an upload and clears it when it succeeds', async () => {
    const user = userEvent.setup();
    let resolveUpload: (() => void) | undefined;
    const onUpload = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveUpload = resolve;
        }),
    );

    render(
      <EvidenceManager attachments={[]} onUpload={onUpload} onDownload={vi.fn()} />,
    );

    await user.upload(screen.getByLabelText('Attach evidence'), makeFile());

    expect(await screen.findByText('Uploading…')).toBeInTheDocument();

    resolveUpload?.();
    await waitFor(() => {
      expect(screen.queryByText('Uploading…')).not.toBeInTheDocument();
    });
  });

  it('keeps a failed upload in the list and retries it', async () => {
    const user = userEvent.setup();
    const onUpload = vi
      .fn()
      .mockRejectedValueOnce(new Error('The file type is not supported.'))
      .mockResolvedValueOnce(undefined);

    render(
      <EvidenceManager attachments={[]} onUpload={onUpload} onDownload={vi.fn()} />,
    );

    await user.upload(screen.getByLabelText('Attach evidence'), makeFile());

    expect(
      await screen.findByText('The file type is not supported.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(onUpload).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.queryByText('Retry')).not.toBeInTheDocument();
    });
  });

  it('lets the reader remove a failed upload', async () => {
    const user = userEvent.setup();
    const onUpload = vi.fn().mockRejectedValue(new Error('Upload failed.'));

    render(
      <EvidenceManager attachments={[]} onUpload={onUpload} onDownload={vi.fn()} />,
    );

    await user.upload(screen.getByLabelText('Attach evidence'), makeFile());
    await screen.findByText('Upload failed.');

    await user.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => {
      expect(screen.queryByText('Upload failed.')).not.toBeInTheDocument();
    });
  });

  it('reports an inaccessible download', async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn().mockRejectedValue(new Error('Forbidden.'));

    render(
      <EvidenceManager
        attachments={[buildAttachment()]}
        onUpload={vi.fn()}
        onDownload={onDownload}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Download' }));

    expect(await screen.findByText('Forbidden.')).toBeInTheDocument();
    expect(screen.getByText('Download unavailable')).toBeInTheDocument();
  });

  it('offers the annotator only when the strokes can be stored', async () => {
    const user = userEvent.setup();
    const onSaveAnnotations = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <EvidenceManager
        attachments={[buildAttachment()]}
        onUpload={vi.fn()}
        onDownload={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'Preview and annotate' }),
    ).not.toBeInTheDocument();

    rerender(
      <EvidenceManager
        attachments={[buildAttachment()]}
        onUpload={vi.fn()}
        onDownload={vi.fn()}
        onSaveAnnotations={onSaveAnnotations}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Preview and annotate' }),
    );

    expect(
      screen.getByText(/Preview and annotate — photo\.png/),
    ).toBeInTheDocument();
  });

  it('shows the empty state and hides the upload when it is read-only', () => {
    render(
      <EvidenceManager
        attachments={[]}
        onUpload={vi.fn()}
        onDownload={vi.fn()}
        readOnly
      />,
    );

    expect(
      screen.getByText('No evidence has been attached yet.'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Attach evidence')).not.toBeInTheDocument();
  });
});
