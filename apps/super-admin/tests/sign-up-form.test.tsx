import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SignUpForm } from '@workspace/ui/components/forms/sign-up-form';

describe('SignUpForm', () => {
  it('activates an invitation with the token, name, and password', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <SignUpForm
        token="invitation-token"
        invitation={{
          email: 'invited@example.com',
          role: 'INITIATOR',
          status: 'pending',
          expiresAt: '2026-12-20',
        }}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText('Your name'), 'Invited User');
    await user.type(screen.getByLabelText('Create password'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Activate account' }));

    expect(onSubmit).toHaveBeenCalledWith({
      token: 'invitation-token',
      password: 'Password123!',
      name: 'Invited User',
    });
  });

  it('shows expired and revoked invitation errors', () => {
    const { rerender } = render(
      <SignUpForm token="expired" onSubmit={vi.fn()} error="Invitation has expired" />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Invitation has expired');

    rerender(<SignUpForm token="revoked" onSubmit={vi.fn()} error="Invitation is already revoked" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invitation is already revoked');
  });
});
