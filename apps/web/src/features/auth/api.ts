import type { CurrentUser } from '@hd-visit/shared';
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}
let csrfToken = '';
export function clearSession() {
  csrfToken = '';
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  if (init.method && init.method !== 'GET' && csrfToken) headers.set('X-CSRF-Token', csrfToken);
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, { ...init, headers, credentials: 'same-origin' });
  } catch {
    throw new ApiError('The server could not be reached. Please try again.', 0);
  }
  const content = (await response.json().catch(() => null)) as {
    data: T;
    error?: { message?: string; fields?: Record<string, string> };
  } | null;
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login')
      window.dispatchEvent(new Event('hd-session-expired'));
    throw new ApiError(
      content?.error?.message ?? 'The request could not be completed.',
      response.status,
      content?.error?.fields ?? {},
    );
  }
  if (!content) throw new ApiError('The server returned an invalid response.', response.status);
  return content.data;
}
export async function authenticate(credentials: {
  userId: string;
  password: string;
}): Promise<CurrentUser> {
  const result = await api<{ user: CurrentUser; csrfToken: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  csrfToken = result.csrfToken;
  return result.user;
}
export async function currentSession(): Promise<CurrentUser> {
  const result = await api<{ user: CurrentUser; csrfToken: string }>('/auth/me');
  csrfToken = result.csrfToken;
  return result.user;
}
