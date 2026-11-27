import { createContext, useContext } from 'react';
import type { CurrentUser } from '@hd-visit/shared';
export interface SessionValue {
  user: CurrentUser | null;
  checking: boolean;
  login: (values: { userId: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}
export const SessionContext = createContext<SessionValue | null>(null);
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider is required.');
  return value;
}
