import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import {
  addNote,
  deleteAllUserSessions,
  deleteUserSession,
  listNotes,
  listUserProviderIds,
  listUserSessions,
  type NoteRecord,
  type SessionRecord,
} from './db.ts';
import {
  formatDeviceLabel,
  getAuth,
  readAllowedOrigins,
  readSignedInSession,
  withClientIpHeader,
  type SessionCheckResult,
} from './people/auth.ts';

const MAX_NOTE_LENGTH = 500;
const BLOCKED_AUTH_PATHS = new Set(['/api/auth/get-session', '/api/auth/list-sessions']);

export type AppDeps = {
  listNotes: () => Promise<NoteRecord[]>;
  addNote: (text: string) => Promise<NoteRecord>;
  handleAuth?: (request: Request) => Promise<Response>;
  getSession?: (headers: Headers) => Promise<SessionCheckResult>;
  listUserProviderIds?: (userId: string) => Promise<string[]>;
  listUserSessions?: (userId: string) => Promise<SessionRecord[]>;
  deleteUserSession?: (userId: string, sessionId: string) => Promise<boolean>;
  deleteAllUserSessions?: (userId: string) => Promise<number>;
  allowedOrigins?: string[];
};

const defaultDeps: AppDeps = { listNotes, addNote };

function readSocketIp(context: Context): string {
  // In unit tests, `app.request()` has no live TCP socket, so `getConnInfo` throws.
  try {
    return getConnInfo(context).remote.address || '';
  } catch {
    return '';
  }
}

function clearSessionCookies(context: Context) {
  context.header('set-cookie', 'zuno.session_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax', { append: true });
  context.header('set-cookie', '__Secure-zuno.session_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure', { append: true });
}

function isAllowedOrigin(context: Context, allowedOrigins: string[]): boolean {
  const origin = context.req.header('origin');
  if (!origin) return true;
  return allowedOrigins.includes(origin);
}

/**
 * Builds Zuno's HTTP app without opening a network port.
 * Tests call `app.request(...)` directly; `index.ts` attaches it to Node's HTTP server.
 */
export function createApp(deps: AppDeps = defaultDeps) {
  const app = new Hono();

  const resolveSession = deps.getSession || readSignedInSession;
  const resolveProviders = deps.listUserProviderIds || listUserProviderIds;
  const resolveSessions = deps.listUserSessions || listUserSessions;
  const removeOneSession = deps.deleteUserSession || deleteUserSession;
  const removeAllSessions = deps.deleteAllUserSessions || deleteAllUserSessions;
  const allowedOrigins = deps.allowedOrigins || readAllowedOrigins();

  // Allow only Zuno's frontend and server origins to send cookies and preflighted DELETEs.
  app.use(
    '/api/*',
    cors({
      origin: allowedOrigins,
      credentials: true,
      allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
    }),
  );

  async function requireSession(context: Context) {
    const check = await resolveSession(context.req.raw.headers);
    for (const cookie of check.setCookies) {
      context.header('set-cookie', cookie, { append: true });
    }
    return check.auth;
  }

  // --- Routes ---

  app.get('/api/health', (context) => {
    return context.json({ ok: true, service: 'zuno-server' });
  });

  // Safe profile route: never leaks raw `session.token` to page JavaScript.
  app.get('/api/me', async (context) => {
    const auth = await requireSession(context);
    if (!auth) {
      return context.json({ error: 'Please sign in.' }, 401);
    }

    const providers = await resolveProviders(auth.user.id);
    return context.json({ user: auth.user, providers });
  });

  // Safe device list: exposes `id` + readable device info, never `session.token`.
  app.get('/api/sessions', async (context) => {
    const auth = await requireSession(context);
    if (!auth) {
      return context.json({ error: 'Please sign in.' }, 401);
    }

    const rows = await resolveSessions(auth.user.id);
    const sessions = rows.map((row) => ({
      id: row.id,
      device: formatDeviceLabel(row.userAgent),
      ipAddress: row.ipAddress || '',
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      expiresAt: row.expiresAt,
      isCurrent: row.id === auth.sessionId,
    }));

    return context.json({ sessions });
  });

  app.delete('/api/sessions/:id', async (context) => {
    if (!isAllowedOrigin(context, allowedOrigins)) {
      return context.json({ error: 'Origin not allowed.' }, 403);
    }

    const auth = await requireSession(context);
    if (!auth) {
      return context.json({ error: 'Please sign in.' }, 401);
    }

    const targetId = context.req.param('id');
    const deleted = await removeOneSession(auth.user.id, targetId);
    if (!deleted) {
      return context.json({ error: 'Not found' }, 404);
    }

    if (targetId === auth.sessionId) {
      clearSessionCookies(context);
    }

    return context.json({ ok: true });
  });

  app.delete('/api/sessions', async (context) => {
    if (!isAllowedOrigin(context, allowedOrigins)) {
      return context.json({ error: 'Origin not allowed.' }, 403);
    }

    const auth = await requireSession(context);
    if (!auth) {
      return context.json({ error: 'Please sign in.' }, 401);
    }

    await removeAllSessions(auth.user.id);
    clearSessionCookies(context);
    return context.json({ ok: true });
  });

  // Forward sign-in, callback, sign-out, and account-delete routes to Better Auth.
  app.all('/api/auth/*', (context) => {
    // Close built-in session JSON endpoints so `session.token` can never leak to scripts.
    const cleanPath = context.req.path.replace(/\/$/, '');
    if (BLOCKED_AUTH_PATHS.has(cleanPath)) {
      return context.json({ error: 'Not found' }, 404);
    }

    const requestWithIp = withClientIpHeader(context.req.raw, readSocketIp(context));
    if (deps.handleAuth) {
      return deps.handleAuth(requestWithIp);
    }

    return getAuth().handler(requestWithIp);
  });

  // Temporary smoke-test routes to verify PostgreSQL persistence across server restarts.
  app.get('/api/notes', async (context) => {
    const notes = await deps.listNotes();
    return context.json({ notes });
  });

  app.post('/api/notes', async (context) => {
    let body: unknown = null;
    try {
      body = await context.req.json();
    } catch {
      return context.json({ error: 'Send valid JSON with a "text" string.' }, 400);
    }

    let text = '';
    if (typeof body === 'object' && body !== null && 'text' in body && typeof body.text === 'string') {
      text = body.text.trim();
    }

    if (!text) {
      return context.json({ error: 'Provide a non-empty "text" string.' }, 400);
    }

    if (text.length > MAX_NOTE_LENGTH) {
      return context.json({ error: `Note text must be ${MAX_NOTE_LENGTH} characters or fewer.` }, 400);
    }

    const note = await deps.addNote(text);
    return context.json({ note }, 201);
  });

  // --- Error handling ---

  app.notFound((context) => {
    return context.json({ error: 'Not found' }, 404);
  });

  // Log details on the server, but return a generic message so internals never leak to clients.
  app.onError((error, context) => {
    console.error('Unhandled server error:', error);
    return context.json({ error: 'Internal server error' }, 500);
  });

  return app;
}

export const app = createApp();
