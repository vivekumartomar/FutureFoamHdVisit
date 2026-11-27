import { ConfirmDialog } from '../components/Modal';
import { MESSAGES } from '@hd-visit/shared';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import brand from '../assets/frs-shell-brand.png';
import profile from '../assets/frs-profile.png';
import { Icon } from './Icon';

interface AppShellProps {
  /** Explicit fixture, never accepted as authenticated identity. */
  role: 'A' | 'SM' | 'SR';
  basePath: string;
  usersPath?: string;
  accountName?: string;
  onLogout?: () => Promise<void>;
}

export function AppShell({
  role,
  basePath,
  usersPath,
  accountName = 'Demo Account',
  onLogout,
}: AppShellProps) {
  const [logoutOpen, setLogoutOpen] = useState(false),
    [logoutBusy, setLogoutBusy] = useState(false),
    [logoutError, setLogoutError] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [storeExpanded, setStoreExpanded] = useState(true);
  const [settingsExpanded, setSettingsExpanded] = useState(true);

  return (
    <div className={`app-shell${collapsed ? ' app-shell--collapsed' : ''}`}>
      <aside className="sidebar" aria-label="Application sidebar">
        <div className="brand" aria-label="Future Foam HD Store Visits">
          <img src={brand} alt="Future Foam HD Store Visits" />
        </div>
        <nav aria-label="Main navigation">
          <button
            type="button"
            className="navigation-group"
            aria-label="Store"
            aria-expanded={storeExpanded}
            aria-controls="store-navigation"
            onClick={() => setStoreExpanded((value) => !value)}
          >
            <Icon name="store" />
            <span className="navigation-label">Store</span>
            <span className="group-caret" aria-hidden="true">
              {storeExpanded ? '⌄' : '›'}
            </span>
          </button>
          <div id="store-navigation" hidden={!storeExpanded}>
            <NavLink to={`${basePath}/stores`} className="navigation-link" aria-label="List">
              <Icon name="list" />
              <span className="navigation-label">List</span>
            </NavLink>
            <NavLink to={`${basePath}/visits`} className="navigation-link" aria-label="Visit">
              <Icon name="visit" />
              <span className="navigation-label">Visit</span>
            </NavLink>
          </div>
          {role === 'A' && (
            <>
              <button
                type="button"
                className="navigation-group"
                aria-label="Settings"
                aria-expanded={settingsExpanded}
                aria-controls="settings-navigation"
                onClick={() => setSettingsExpanded((value) => !value)}
              >
                <Icon name="settings" />
                <span className="navigation-label">Settings</span>
                <span className="group-caret" aria-hidden="true">
                  {settingsExpanded ? '⌄' : '›'}
                </span>
              </button>
              <div id="settings-navigation" hidden={!settingsExpanded}>
                <NavLink
                  to={usersPath ?? `${basePath}/users`}
                  className="navigation-link"
                  aria-label="Users"
                >
                  <Icon name="users" />
                  <span className="navigation-label">Users</span>
                </NavLink>
              </div>
            </>
          )}
        </nav>
      </aside>
      <div className="shell-workspace">
        <header className="app-header">
          <button
            type="button"
            className="icon-button menu-toggle"
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            <Icon name="menu" />
          </button>
          <div className="account-display">
            <span>{accountName}</span>
            <img className="profile-image" src={profile} alt={`${accountName} profile`} />
            {/* No session exists in a fixture. Logout is wired only after Q03 is decided. */}
            <button
              type="button"
              className="icon-button"
              aria-label="Logout"
              disabled={!onLogout}
              onClick={() => setLogoutOpen(true)}
            >
              <Icon name="logout" />
            </button>
          </div>
        </header>
        <main className="page-content" id="main-content">
          <Outlet />
        </main>
        {logoutError && (
          <p role="alert" className="form-error">
            {logoutError}
          </p>
        )}
        {logoutOpen && (
          <ConfirmDialog
            title="Future Foam HD Store Visits"
            message={MESSAGES.logout}
            busy={logoutBusy}
            onCancel={() => setLogoutOpen(false)}
            onConfirm={() => {
              if (!onLogout) return;
              setLogoutBusy(true);
              void onLogout()
                .then(() => setLogoutOpen(false))
                .catch((e: unknown) =>
                  setLogoutError(e instanceof Error ? e.message : MESSAGES.invalid),
                )
                .finally(() => setLogoutBusy(false));
            }}
          />
        )}
      </div>
    </div>
  );
}
