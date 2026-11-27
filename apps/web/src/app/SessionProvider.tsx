import { useEffect, useState, type ReactNode } from 'react';
import type { CurrentUser } from '@hd-visit/shared';
import { api, authenticate, clearSession, currentSession } from '../features/auth/api';
import { SessionContext } from './useSession';
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null),
    [checking, setChecking] = useState(true);
  useEffect(() => {
    let active = true;
    void currentSession()
      .then((value) => {
        if (active) setUser(value);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    const expired = () => {
      clearSession();
      setUser(null);
    };
    window.addEventListener('hd-session-expired', expired);
    return () => {
      active = false;
      window.removeEventListener('hd-session-expired', expired);
    };
  }, []);
  return (
    <SessionContext
      value={{
        user,
        checking,
        login: async (values) => {
          setUser(await authenticate(values));
        },
        logout: async () => {
          await api('/auth/logout', { method: 'POST' });
          clearSession();
          setUser(null);
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
