import { Navigate } from 'react-router-dom';
import { AppShell } from '../layout/AppShell';
import { useSession } from './useSession';
export function ProtectedLayout() {
  const session = useSession();
  if (session.checking) return <p role="status">Loading…</p>;
  if (!session.user) return <Navigate to="/login" replace />;
  return (
    <AppShell
      role={session.user.userLevel}
      basePath=""
      usersPath="/settings/users"
      accountName={session.user.userName || session.user.userId}
      onLogout={session.logout}
    />
  );
}
