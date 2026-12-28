/**
 * Plain HTTP bridge between Zuno's frontend and the backend auth/session endpoints.
 * Calls relative `/api/...` routes (proxied to port 5281 in dev by vite.config.ts)
 * and always sends browser cookies with `credentials: 'include'`.
 */

export type AuthProvider = 'google' | 'github' | 'discord';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

export type MeResult =
  | { status: 'signed-in'; user: AuthUser; providers: string[] }
  | { status: 'signed-out' }
  | { status: 'offline' };

export type DeviceSession = {
  id: string;
  device: string;
  ipAddress: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

/** Checks who is currently signed in without exposing raw session tokens. */
export async function fetchMe(): Promise<MeResult> {
  try {
    const response = await fetch('/api/me', { credentials: 'include' });
    if (response.status === 401) {
      return { status: 'signed-out' };
    }
    if (!response.ok) {
      return { status: 'offline' };
    }

    const data = (await response.json()) as { user: AuthUser; providers: string[] };
    return { status: 'signed-in', user: data.user, providers: data.providers };
  } catch {
    return { status: 'offline' };
  }
}

/** Starts OAuth login with Google, GitHub, or Discord and returns the user to this app. */
export async function startSignIn(provider: AuthProvider, returnPath = '/'): Promise<void> {
  const returnUrl = new URL(returnPath, window.location.origin).href;

  const response = await fetch('/api/auth/sign-in/social', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      provider,
      callbackURL: returnUrl,
      errorCallbackURL: returnUrl,
    }),
  });

  if (!response.ok) {
    throw new Error(`Could not start ${provider} sign-in (${response.status}).`);
  }

  const data = (await response.json()) as { url?: string };
  if (!data.url) {
    throw new Error(`No redirect URL returned for ${provider}.`);
  }

  window.location.assign(data.url);
}

/** Lists active signed-in devices for the current user. */
export async function listDevices(): Promise<DeviceSession[]> {
  const response = await fetch('/api/sessions', { credentials: 'include' });
  if (!response.ok) {
    throw new Error(`Could not load devices (${response.status}).`);
  }

  const data = (await response.json()) as { sessions: DeviceSession[] };
  return data.sessions;
}

/** Signs out one specific device by its session ID. */
export async function signOutDevice(sessionId: string): Promise<void> {
  const response = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Could not sign out device (${response.status}).`);
  }
}

/** Signs out every device for the current user. */
export async function signOutEverywhere(): Promise<void> {
  const response = await fetch('/api/sessions', {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Could not sign out everywhere (${response.status}).`);
  }
}

/** Signs out only the current browser session. */
export async function signOutCurrent(): Promise<void> {
  const response = await fetch('/api/auth/sign-out', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });

  if (!response.ok) {
    throw new Error(`Could not sign out (${response.status}).`);
  }
}

/** Deletes the current user account on Zuno's server (local browser docs stay intact). */
export async function deleteMyAccount(): Promise<'deleted' | 'needs-fresh-login'> {
  const response = await fetch('/api/auth/delete-user', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });

  if (response.status === 400 || response.status === 403) {
    return 'needs-fresh-login';
  }

  if (!response.ok) {
    throw new Error(`Could not delete account (${response.status}).`);
  }

  return 'deleted';
}
