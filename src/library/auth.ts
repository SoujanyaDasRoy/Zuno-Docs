/**
 * Plain HTTP bridge between Zuno's frontend and the backend auth/session endpoints.
 * Calls relative `/api/...` routes (proxied to port 5281 in dev by vite.config.ts)
 * and always sends browser cookies with `credentials: 'include'`.
 */

/** The accounts people can sign in with, by the names their owners use. */
export const providers = { google: 'Google', github: 'GitHub', discord: 'Discord' } as const;
export type AuthProvider = keyof typeof providers;

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

export type MeResult =
  | { status: 'signed-in'; user: AuthUser; providers: AuthProvider[] }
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

/** Checks who is currently signed in without exposing raw session tokens. A server that takes too long counts as not there. */
export async function fetchMe(): Promise<MeResult> {
  try {
    const response = await fetch('/api/me', { credentials: 'include', signal: AbortSignal.timeout(8000) });
    if (response.status === 401) {
      return { status: 'signed-out' };
    }
    if (!response.ok) {
      return { status: 'offline' };
    }

    const data = (await response.json()) as { user: AuthUser; providers: AuthProvider[] };
    return { status: 'signed-in', user: data.user, providers: data.providers };
  } catch {
    return { status: 'offline' };
  }
}

/**
 * Sends you on to Google, GitHub or Discord to sign in. From there you come back to `done`,
 * or to `failed` with `?error=` and a code added to it. Both are full addresses of this site.
 * If it can't start, you stay on the page and it gives back why.
 */
export async function startSignIn(provider: AuthProvider, done: string, failed: string) {
  try {
    const response = await fetch('/api/auth/sign-in/social', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ provider, callbackURL: done, errorCallbackURL: failed }),
    });
    // Zuno's server gives this reason. Where there is no server, the web host answers 404 with a page of its own.
    if (response.status === 404 && (await response.json()).code === 'PROVIDER_NOT_FOUND') return 'not_set_up';
    if (response.status === 429) return 'too_many';
    if (!response.ok) throw new Error(`Could not start ${provider} sign-in (${response.status}).`);

    const { url } = (await response.json()) as { url: string };
    location.assign(url);
  } catch (error) {
    console.error(error);
    return 'no_server';
  }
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
