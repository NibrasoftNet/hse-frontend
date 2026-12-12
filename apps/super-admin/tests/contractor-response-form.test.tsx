import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ContractorResponseForm } from '@workspace/ui/components/finding/contractor-response-form';
import { buildAttachment } from './fixtures';

type User = ReturnType<typeof userEvent.setup>;

function makeFile(name: string, type = 'image/png') {
  return new File(['binary'], name, { type });
}

/** Fills the corrective-action step and opens the preventive-action step. */
async function goToPreventiveStep(user: User) {
  await user.type(
    screen.getByLabelText(/Corrective action taken/i),
    'Guardrail installed.',
  );
  await user.type(
    screen.getByLabelText('Completion date and time'),
    '2026-12-04T09:00',
  );
  await user.click(screen.getByRole('button', { name: 'Next' }));
}

/** Fills the preventive-action step and opens the evidence step. */
async function goToEvidenceStep(user: User) {
  await goToPreventiveStep(user);
  await user.type(
    screen.getByLabelText(/Preventive action planned/i),
    'Weekly inspection added.',
  );
  await user.click(screen.getByRole('button', { name: 'Next' }));
}

/** Walks every step that carries a value and opens the signature step. */
async function goToReviewStep(user: User) {
  await goToEvidenceStep(user);
  await user.click(screen.getByRole('button', { name: 'Next' }));
}

async function sign(user: User) {
  await user.type(
    screen.getByPlaceholderText(/type the full name/i),
    'S. Supervisor',
  );
}

function renderForm(investigationRequired: boolean, options: {
  attachments?: ReturnType<typeof buildAttachment>[];
  onDownload?: (attachment: unknown) => Promise<void>;
} = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();
  render(
    <ContractorResponseForm
      recordNumber="HSE-FR-00001"
      investigationRequired={investigationRequired}
      attachments={options.attachments ?? []}
      onDownload={options.onDownload}
      onCancel={onCancel}
      onSubmit={onSubmit}
    />,
  );
  return { onSubmit, onCancel };
}

describe('ContractorResponseForm', () => {
  it('blocks the response while the mandatory investigation report is missing', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm(true);

    await goToEvidenceStep(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Attach the investigation report before submitting the response.',
      ),
    ).toBeInTheDocument();
  });

  it('does not let general evidence satisfy the investigation report gate', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm(true);

    await goToEvidenceStep(user);
    await user.upload(
      screen.getByLabelText('Supporting evidence'),
      makeFile('general-evidence.png'),
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Attach the investigation report before submitting the response.',
      ),
    ).toBeInTheDocument();
  });

  it('submits the report separately from the general evidence', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm(true);

    await goToEvidenceStep(user);
    await user.upload(
      screen.getByLabelText('Supporting evidence'),
      makeFile('general-evidence.png'),
    );
    await user.upload(
      screen.getByLabelText('Investigation report (mandatory)'),
      makeFile('investigation-report.png'),
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await sign(user);
    await user.click(
      screen.getByRole('button', { name: /submit response for verification/i }),
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    const [, evidenceFiles, report] = onSubmit.mock.calls[0]!;
    expect(evidenceFiles).toHaveLength(1);
    expect(evidenceFiles[0].name).toBe('general-evidence.png');
    expect(report.name).toBe('investigation-report.png');
  });

  it('requires the corrective action, the preventive action, the time, and the signature', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm(false);

    // The first step blocks the response until the corrective action and the
    // completion time are given.
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      screen.getByText('Describe the corrective action taken.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Enter the date and time the corrective action was completed.',
      ),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Corrective action taken/i),
      'Guardrail installed.',
    );
    await user.type(
      screen.getByLabelText('Completion date and time'),
      '2026-12-04T09:00',
    );
    await user.click(screen.getByRole('button', { name: 'Next' }));

    // The second step blocks the response until the preventive action is
    // given.
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      screen.getByText('Describe the preventive action planned.'),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Preventive action planned/i),
      'Weekly inspection added.',
    );
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    // The signature is the last gate before the response is submitted.
    await user.click(
      screen.getByRole('button', { name: /submit response for verification/i }),
    );
    expect(
      screen.getByText('Capture the supervisor signature.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('opens the stored evidence of the previous response', async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn().mockResolvedValue(undefined);
    renderForm(false, {
      attachments: [buildAttachment({ id: 'stored-attachment' })],
      onDownload,
    });

    await goToEvidenceStep(user);
    await user.click(screen.getByRole('button', { name: 'Download' }));

    await waitFor(() => {
      expect(onDownload).toHaveBeenCalledTimes(1);
    });
  });

  it('asks for confirmation before leaving the completed last step', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderForm(false);

    await goToReviewStep(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByText('Discard this response?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard and leave' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
