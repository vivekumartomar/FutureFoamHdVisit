import { AppShell } from '../src/layout/AppShell';
import { ShellPage } from '../src/layout/ShellPage';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../src/app/SessionProvider';
import { createAppRoutes } from '../src/app/routes';

function renderRoute(path: string, shell = true) {
  const role = path.includes('/SM/') ? 'SM' : path.includes('/SR/') ? 'SR' : 'A';
  const routes = shell
    ? [
        {
          path: `/__preview/${role}`,
          element: <AppShell role={role} basePath={`/__preview/${role}`} />,
          children: [
            { path: 'stores', element: <ShellPage title="Stores" /> },
            { path: 'visits', element: <ShellPage title="Store Visits" /> },
            ...(role === 'A' ? [{ path: 'users', element: <ShellPage title="Users" /> }] : []),
          ],
        },
      ]
    : createAppRoutes();
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    path !== '/' ? (
      <RouterProvider router={router} />
    ) : (
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    ),
  );
  return router;
}

describe('FRS shell fixtures', () => {
  it('collapses without losing the active route and keeps account/profile inert', async () => {
    const user = userEvent.setup();
    const router = renderRoute('/__preview/A/visits');
    const visitLink = screen.getByRole('link', { name: 'Visit' });
    expect(visitLink).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }));
    expect(screen.getByRole('button', { name: 'Expand menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('heading', { name: 'Store Visits' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/__preview/A/visits');
    await user.click(screen.getByText('Demo Account', { exact: true }));
    await user.click(screen.getByAltText('Demo Account profile'));
    expect(router.state.location.pathname).toBe('/__preview/A/visits');
    expect(screen.getByRole('button', { name: 'Logout' })).toBeDisabled();
  });

  it('navigates between empty shell outlets without introducing business controls', async () => {
    const user = userEvent.setup();
    renderRoute('/__preview/A/stores');
    expect(screen.getByRole('heading', { name: 'Stores' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Users' }));
    expect(screen.getByRole('heading', { name: 'Users' })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New' })).not.toBeInTheDocument();
  });

  it.each(['SM', 'SR'])('renders only Store navigation for the %s fixture', (role) => {
    renderRoute(`/__preview/${role}/stores`);
    const nav = within(screen.getByRole('navigation', { name: 'Main navigation' }));
    expect(nav.getByRole('link', { name: 'List' })).toBeVisible();
    expect(nav.getByRole('link', { name: 'Visit' })).toBeVisible();
    expect(nav.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(nav.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
  });

  it('never enables development preview routes in the production route set', () => {
    renderRoute('/__preview/A/stores', false);
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('opens the FRS login at root without exposing the authenticated workspace', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: { message: 'Please sign in.' } }),
      }),
    );
    renderRoute('/', false);
    expect(await screen.findByRole('heading', { name: 'Sign into your account' })).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    vi.unstubAllGlobals();
  });
});
