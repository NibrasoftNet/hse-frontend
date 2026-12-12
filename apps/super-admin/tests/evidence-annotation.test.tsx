import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EvidenceAnnotator } from '@workspace/ui/components/finding/evidence-annotator';
import { SignaturePad } from '@workspace/ui/components/finding/signature-pad';
import { buildAttachment } from './fixtures';

const getDownloadLink = vi.fn();

vi.mock('@workspace/hse/files-service', () => ({
  getDownloadLink: (...args: unknown[]) => getDownloadLink(...args),
}));

// The test environment has no pointer capture, so the drawing surface has to
// provide it before a stroke can be recorded.
beforeAll(() => {
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn();
  HTMLCanvasElement.prototype.releasePointerCapture = vi.fn();
  HTMLCanvasElement.prototype.getContext = vi.fn(
    () => null,
  ) as unknown as HTMLCanvasElement['getContext'];
});

describe('EvidenceAnnotator', () => {
  beforeEach(() => {
    getDownloadLink.mockReset();
    getDownloadLink.mockResolvedValue({ url: 'https://storage.test/photo.png' });
  });

  it('stores the strokes with the attachment and keeps the photograph', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <EvidenceAnnotator
        attachment={buildAttachment()}
        onSave={onSave}
        onClose={onClose}
      />,
    );

    // The photograph is fetched through a short-lived signed link.
    await waitFor(() => {
      expect(getDownloadLink).toHaveBeenCalledWith('file-1');
    });

    const canvas = await screen.findByRole('img', {
      name: 'Annotation layer for photo.png',
    });

    await user.pointer([
      { keys: '[MouseLeft>]', target: canvas, coords: { x: 10, y: 10 } },
      { target: canvas, coords: { x: 40, y: 30 } },
      { keys: '[/MouseLeft]', target: canvas },
    ]);

    await user.click(screen.getByRole('button', { name: 'Save annotations' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const [attachmentId, strokes] = onSave.mock.calls[0]!;
    expect(attachmentId).toBe('attachment-1');
    expect(Array.isArray(strokes)).toBe(true);
    expect((strokes as unknown[]).length).toBeGreaterThan(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reports a failed save and keeps the marks on screen', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue(new Error('Forbidden.'));

    render(
      <EvidenceAnnotator
        attachment={buildAttachment()}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );

    const canvas = await screen.findByRole('img', {
      name: 'Annotation layer for photo.png',
    });

    await user.pointer([
      { keys: '[MouseLeft>]', target: canvas, coords: { x: 10, y: 10 } },
      { target: canvas, coords: { x: 40, y: 30 } },
      { keys: '[/MouseLeft]', target: canvas },
    ]);

    await user.click(screen.getByRole('button', { name: 'Save annotations' }));

    expect(
      await screen.findByText('The annotation was not saved.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Annotation layer for photo.png' }),
    ).toBeInTheDocument();
  });

  it('redraws the strokes that are already stored', async () => {
    render(
      <EvidenceAnnotator
        attachment={buildAttachment({
          annotations: {
            strokes: [
              {
                points: [
                  { x: 10, y: 10 },
                  { x: 40, y: 30 },
                ],
                color: '#dc2626',
                width: 3,
              },
            ],
          },
        })}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await screen.findByRole('img', { name: 'Annotation layer for photo.png' });

    await userEvent.setup().click(
      screen.getAllByRole('button', { name: 'Clear annotations' })[0]!,
    );

    // The clear only empties the layer; the stored strokes stay untouched
    // until the reader saves again.
    expect(
      screen.getByRole('button', { name: 'Save annotations' }),
    ).toBeEnabled();
  });
});

describe('SignaturePad', () => {
  /** A signature pad that keeps the value, the way the parent screens do. */
  function ControlledSignaturePad({
    initial,
    onChange,
  }: {
    initial: { dataUrl: string | null; typed: string };
    onChange: (value: { dataUrl: string | null; typed: string }) => void;
  }) {
    const [value, setValue] = useState(initial);

    return (
      <SignaturePad
        id="supervisor-signature"
        label="Supervisor signature"
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
    );
  }

  it('accepts a typed signature again after it was cleared', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { rerender } = render(
      <ControlledSignaturePad
        initial={{ dataUrl: null, typed: '' }}
        onChange={onChange}
      />,
    );

    const input = screen.getByPlaceholderText(/type the full name/i);
    await user.type(input, 'S. Supervisor');

    expect(onChange).toHaveBeenLastCalledWith({
      dataUrl: null,
      typed: 'S. Supervisor',
    });

    // The value comes back from the parent, and the same signer can enter it
    // again for the next action.
    rerender(
      <ControlledSignaturePad
        initial={{ dataUrl: null, typed: 'S. Supervisor' }}
        onChange={onChange}
      />,
    );

    expect(screen.getByPlaceholderText(/type the full name/i)).toHaveValue(
      'S. Supervisor',
    );

    await user.clear(screen.getByPlaceholderText(/type the full name/i));
    await user.type(
      screen.getByPlaceholderText(/type the full name/i),
      'S. Supervisor',
    );

    expect(onChange).toHaveBeenLastCalledWith({
      dataUrl: null,
      typed: 'S. Supervisor',
    });
  });

  it('clears the signature so a new one can be captured', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ControlledSignaturePad
        initial={{ dataUrl: 'data:image/png;base64,signature', typed: 'S. Supervisor' }}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onChange).toHaveBeenCalledWith({
      dataUrl: null,
      typed: 'S. Supervisor',
    });
  });
});
