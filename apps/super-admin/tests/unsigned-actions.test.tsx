import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ApprovalDecisionDialog,
  ClosureDialog,
  ReturnResponseDialog,
} from '@workspace/ui/components/finding/workflow-dialogs';
import { ContractorResponseForm } from '@workspace/ui/components/finding/contractor-response-form';

type User = ReturnType<typeof userEvent.setup>;

/** Fills the first two steps of the response wizard. */
async function fillResponseActions(user: User) {
  await user.type(
    screen.getByLabelText(/corrective action taken/i),
    'Guardrail installed.',
  );
  await user.type(
    screen.getByLabelText(/completion date and time/i),
    '2026-12-04T06:00',
  );
  await user.click(screen.getByRole('button', { name: 'Next' }));

  await user.type(
    screen.getByLabelText(/preventive action planned/i),
    'Weekly inspection added.',
  );
  await user.click(screen.getByRole('button', { name: 'Next' }));
}

/**
 * The contract of the signed and the commented lifecycle actions.
 *
 * The backend refuses an unsigned decision before the service is reached, so
 * the frontend has to refuse it as well: a user must never be able to record
 * a decision that the API would reject.
 */
describe('the unsigned actions', () => {
  it('keeps the approval blocked until the approver signs', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ApprovalDecisionDialog
        action="approve"
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', {
      name: /confirm approve finding/i,
    });
    expect(confirm).toBeDisabled();

    await user.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the closure blocked until the verifier signs', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ClosureDialog
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: /accept and close/i });
    expect(confirm).toBeDisabled();

    await user.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the return blocked until the reason is written', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ReturnResponseDialog
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: /confirm return/i });
    expect(confirm).toBeDisabled();

    await user.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the response blocked until the supervisor signs', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ContractorResponseForm
        recordNumber="HSE-FR-00001"
        investigationRequired={false}
        attachments={[]}
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await fillResponseActions(user);
    // Leave the evidence step, then submit from the signature step.
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(
      screen.getByRole('button', { name: /submit response for verification/i }),
    );

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Capture the supervisor signature.'),
    ).toBeInTheDocument();
  });

  it('keeps the response blocked until the investigation report is attached', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ContractorResponseForm
        recordNumber="HSE-FR-00001"
        investigationRequired
        attachments={[]}
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await fillResponseActions(user);
    // The evidence step refuses to open the signature step until the report
    // is attached.
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Attach the investigation report before submitting the response.',
      ),
    ).toBeInTheDocument();
  });

  it('submits the response once every gate is satisfied', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ContractorResponseForm
        recordNumber="HSE-FR-00001"
        investigationRequired={false}
        attachments={[]}
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await fillResponseActions(user);
    // Leave the evidence step, sign, then submit.
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.type(
      screen.getByPlaceholderText(/type the full name/i),
      'S. Supervisor',
    );

    await user.click(
      screen.getByRole('button', { name: /submit response for verification/i }),
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    const [values] = onSubmit.mock.calls[0]!;
    expect(values.supervisorSignature).toBe('S. Supervisor');
    expect(values.correctiveAction).toContain('Guardrail installed.');
  });
});
