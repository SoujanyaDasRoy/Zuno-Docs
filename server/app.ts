import { Hono } from 'hono';
import { addNote, listNotes, type NoteRecord } from './db.ts';
import { getAuth } from './people/auth.ts';

const MAX_NOTE_LENGTH = 500;

export type AppDeps = {
  listNotes: () => Promise<NoteRecord[]>;
  addNote: (text: string) => Promise<NoteRecord>;
  handleAuth?: (request: Request) => Promise<Response>;
};

const defaultDeps: AppDeps = { listNotes, addNote };

/**
 * Builds Zuno's HTTP app without opening a network port.
 * Tests call `app.request(...)` directly; `index.ts` attaches it to Node's HTTP server.
 */
export function createApp(deps: AppDeps = defaultDeps) {
  const app = new Hono();

  // --- Routes ---

  app.get('/api/health', (context) => {
    return context.json({ ok: true, service: 'zuno-server' });
  });

  // Forward sign-in, session, and account routes to Better Auth on demand.
  app.all('/api/auth/*', (context) => {
    if (deps.handleAuth) {
      return deps.handleAuth(context.req.raw);
    }

    return getAuth().handler(context.req.raw);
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
