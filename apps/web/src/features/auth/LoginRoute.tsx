import { Navigate } from 'react-router-dom';
import { useSession } from '../../app/useSession';
import { LoginPage } from './LoginPage';
export function LoginRoute() {
  const session = useSession();
  if (session.checking) return <p role="status">Loading…</p>;
  if (session.user) return <Navigate to="/stores" replace />;
  return <LoginPage onLogin={session.login} />;
}
