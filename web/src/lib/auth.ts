export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expiresAt: string;
}

const authStorageKey = 'portfolio_optimizer_auth';

async function requestAuth<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Cannot reach the server. Make sure the API is running.');
  }

  let payload: Record<string, unknown>;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Server returned an invalid response. Is the API server running?');
  }

  if (!response.ok) {
    throw new Error((payload.error as string) || 'Authentication request failed.');
  }
  return payload as T;
}

export function loadStoredSession(): AuthSession | null {
  const raw = localStorage.getItem(authStorageKey);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw) as AuthSession;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(authStorageKey);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(authStorageKey);
    return null;
  }
}

export function saveSession(session: AuthSession) {
  localStorage.setItem(authStorageKey, JSON.stringify(session));
}

export function clearStoredSession() {
  localStorage.removeItem(authStorageKey);
}

export function register(name: string, email: string, password: string) {
  return requestAuth<AuthSession>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export function login(email: string, password: string) {
  return requestAuth<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout(token: string) {
  return requestAuth<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function me(token: string) {
  return requestAuth<{ user: AuthUser }>('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}
