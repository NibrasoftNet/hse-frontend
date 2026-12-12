import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ApprovalDecisionDialog,
  ClosureDialog,
  ExtensionDecisionDialog,
  ExtensionRequestDialog,
  ReturnResponseDialog,
} from '@workspace/ui/components/finding/workflow-dialogs';

describe('ApprovalDecisionDialog', () => {
  it('needs a signature before an approval can be recorded', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ApprovalDecisionDialog
        action="approve"
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: /confirm approve finding/i });
    expect(confirm).toBeDisabled();

    await user.click(screen.getByPlaceholderText(/type the full name/i));
    await user.type(screen.getByPlaceholderText(/type the full name/i), 'A. Approver');

    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith({
      signature: 'A. Approver',
      comment: undefined,
    });
  });

  it('needs twenty characters before a rejection can be recorded', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ApprovalDecisionDialog
        action="reject"
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const reason = screen.getByLabelText('Reason for rejecting the finding');
    const confirm = screen.getByRole('button', { name: /confirm reject finding/i });

    expect(confirm).toBeDisabled();

    await user.type(reason, 'Too short');
    expect(confirm).toBeDisabled();
    expect(screen.getByText(/9\/20 characters/)).toBeInTheDocument();

    await user.clear(reason);
    await user.type(
      reason,
      'The evidence does not show the guardrail that was installed.',
    );

    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith({
      reason: 'The evidence does not show the guardrail that was installed.',
    });
  });

  it('needs a reason before a return can be recorded', async () => {
    const user = userEvent.setup();
    render(
      <ApprovalDecisionDialog
        action="return"
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    const confirm = screen.getByRole('button', { name: /confirm return to initiator/i });
    expect(confirm).toBeDisabled();

    await user.type(
      screen.getByLabelText('Reason for returning the finding'),
      'Please add the photograph.',
    );

    expect(confirm).toBeEnabled();
  });
});

describe('ClosureDialog', () => {
  it('needs the completion time, the comment, and the signature', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ClosureDialog
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: /accept and close/i });
    expect(confirm).toBeDisabled();

    await user.type(
      screen.getByLabelText('Preventive action completion date and time'),
      '2026-12-20T09:00',
    );
    await user.type(
      screen.getByLabelText('Closure comments (mandatory)'),
      'Barrier inspected and signed off.',
    );
    await user.type(
      screen.getByPlaceholderText(/type the full name/i),
      'V. Verifier',
    );

    expect(confirm).toBeEnabled();
    await user.click(confirm);

    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        comment: 'Barrier inspected and signed off.',
        signature: 'V. Verifier',
      }),
    );
  });
});

describe('ReturnResponseDialog', () => {
  it('needs the verification comments', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ReturnResponseDialog
        recordNumber="HSE-FR-00001"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: /confirm return/i });
    expect(confirm).toBeDisabled();

    await user.type(
      screen.getByLabelText('Verification comments (mandatory)'),
      'The photograph shows the barrier still missing.',
    );

    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith({
      reason: 'The photograph shows the barrier still missing.',
    });
  });
});

describe('ExtensionRequestDialog', () => {
  it('needs the requested target and the justification', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ExtensionRequestDialog
        recordNumber="HSE-FR-00001"
        currentTarget="15 Dec 2026, 09:00"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('15 Dec 2026, 09:00')).toBeInTheDocument();

    const confirm = screen.getByRole('button', { name: /send extension request/i });
    expect(confirm).toBeDisabled();

    await user.type(
      screen.getByLabelText('Requested target date and time'),
      '2026-12-22T09:00',
    );
    await user.type(
      screen.getByLabelText('Justification for the extension (mandatory)'),
      'The spare part is on a three week lead time.',
    );

    expect(confirm).toBeEnabled();
    await user.click(confirm);

    expect(onConfirm).toHaveBeenCalledWith({
      newTargetDateTime: '2026-12-22T06:00:00.000Z',
      reason: 'The spare part is on a three week lead time.',
    });
  });
});

describe('ExtensionDecisionDialog', () => {
  it('needs a decision comment for both outcomes', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <ExtensionDecisionDialog
        recordNumber="HSE-FR-00001"
        requestNumber={2}
        previousTarget="15 Dec 2026, 09:00"
        proposedTarget="22 Dec 2026, 09:00"
        reason="Waiting for the spare part."
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const approve = screen.getByRole('button', { name: /approve extension/i });
    const reject = screen.getByRole('button', { name: /reject extension/i });

    expect(approve).toBeDisabled();
    expect(reject).toBeDisabled();

    await user.type(
      screen.getByLabelText('Decision comment (mandatory)'),
      'Approved, the delivery date is confirmed.',
    );

    expect(approve).toBeEnabled();
    expect(reject).toBeEnabled();

    await user.click(approve);
    expect(onConfirm).toHaveBeenCalledWith({
      approved: true,
      comment: 'Approved, the delivery date is confirmed.',
    });
  });
});
