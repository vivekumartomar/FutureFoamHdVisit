import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../src/features/auth/LoginPage';
import { MESSAGES } from '@hd-visit/shared';
describe('FRS login', () => {
  it('masks the password, requires both inputs, and marks blurred empty fields red with the exact tooltip', async () => {
    const user = userEvent.setup();
    render(<LoginPage onLogin={vi.fn()} />);
    const login = screen.getByRole('button', { name: 'Login' }),
      id = screen.getByLabelText('User ID'),
      password = screen.getByLabelText('Password');
    expect(login).toBeDisabled();
    expect(password).toHaveAttribute('type', 'password');
    await user.click(id);
    await user.tab();
    expect(id).toHaveAttribute('aria-invalid', 'true');
    expect(id).toHaveAttribute('title', MESSAGES.required);
    await user.type(id, 'admin');
    expect(login).toBeDisabled();
    await user.type(password, 'a password');
    expect(login).toBeEnabled();
  });
  it('submits the actual entered values, shows authentication errors and never simulates a successful sign-in', async () => {
    const user = userEvent.setup(),
      login = vi.fn().mockRejectedValue(new Error(MESSAGES.loginFailed));
    render(<LoginPage onLogin={login} />);
    await user.type(screen.getByLabelText('User ID'), 'MyUser');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(login).toHaveBeenCalledWith({ userId: 'MyUser', password: 'secret' });
    expect(await screen.findByRole('alert')).toHaveTextContent(MESSAGES.loginFailed);
  });
});
