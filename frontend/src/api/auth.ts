export interface AuthUser {
  id: number;
  name: string;
  identifier: string;
  provider: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

const TOKEN_KEY = 'daytask-auth-token';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseAuthResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Authentication failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string; fields?: Record<string, string> };
      if (body.fields) message = Object.values(body.fields).join(' ');
      else if (body.message) message = body.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function registerUser(payload: {
  name: string;
  identifier: string;
  password: string;
  provider: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseAuthResponse<AuthResponse>(res);
  setAuthToken(data.token);
  return data;
}

export async function loginUser(payload: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseAuthResponse<AuthResponse>(res);
  setAuthToken(data.token);
  return data;
}

export async function oauthLogin(payload: {
  provider: string;
  name: string;
  identifier: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/oauth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseAuthResponse<AuthResponse>(res);
  setAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await fetch('/api/auth/me', {
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    setAuthToken(null);
    throw new Error('Session expired.');
  }
  return (await res.json()) as AuthUser;
}
