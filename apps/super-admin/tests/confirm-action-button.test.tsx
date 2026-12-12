import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmActionButton } from '@workspace/ui/components/admin/admin-ui';

vi.mock('@workspace/hse/use-permissions', () => ({
  usePermission: () => ({ allowed: true, resolved: true }),
}));

describe('ConfirmActionButton', () => {
  it('only confirms after the user accepts the alert dialog', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ConfirmActionButton
        label="Delete record"
        title="Delete this record?"
        description="This action cannot be undone."
        confirmLabel="Confirm delete"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});