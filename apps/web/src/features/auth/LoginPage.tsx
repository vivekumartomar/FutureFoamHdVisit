import { useState, type FormEvent } from 'react';
import { MESSAGES } from '@hd-visit/shared';
import logo from '../../assets/frs-login-logo.png';

export interface Credentials {
  userId: string;
  password: string;
}
export function LoginPage({ onLogin }: { onLogin: (credentials: Credentials) => Promise<void> }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ userId: false, password: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId.trim() || !password || busy) return;
    setBusy(true);
    setError('');
    try {
      await onLogin({ userId, password });
    } catch (error) {
      setError(error instanceof Error ? error.message : MESSAGES.loginFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <form
        className="login-panel"
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
        aria-label="Sign into your account"
      >
        <img className="login-logo" src={logo} alt="Future Foam" />
        <h1>Sign into your account</h1>
        <div className="login-input-wrap">
          <input
            aria-label="User ID"
            aria-required="true"
            aria-invalid={touched.userId && !userId.trim()}
            title={touched.userId && !userId.trim() ? MESSAGES.required : undefined}
            className={touched.userId && !userId.trim() ? 'invalid-field' : ''}
            name="userId"
            autoComplete="username"
            placeholder="user id"
            maxLength={50}
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            onBlur={() => setTouched((old) => ({ ...old, userId: true }))}
          />
          <svg
            className="login-input-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="12" cy="6" r="5" />
            <path d="M3 23v-5a9 9 0 0 1 18 0v5z" />
          </svg>
        </div>
        <div className="login-input-wrap">
          <input
            aria-label="Password"
            aria-required="true"
            aria-invalid={touched.password && !password}
            title={touched.password && !password ? MESSAGES.required : undefined}
            className={touched.password && !password ? 'invalid-field' : ''}
            name="password"
            autoComplete="current-password"
            placeholder="Password"
            maxLength={128}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((old) => ({ ...old, password: true }))}
          />
          <svg
            className="login-input-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z" />
          </svg>
        </div>
        <button
          className="login-submit"
          type="submit"
          disabled={!userId.trim() || !password || busy}
        >
          Login<span aria-hidden="true">›</span>
        </button>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
