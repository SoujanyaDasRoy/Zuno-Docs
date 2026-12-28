import { Hono } from 'hono';

/**
 * Builds Zuno's HTTP app without opening a network port.
 * Tests call `app.request(...)` directly; `index.ts` attaches it to Node's HTTP server.
 * Add each feature's module (database, sign-in, sharing) as it is built rather than creating empty folders early.
 */
export function createApp() {
  const app = new Hono();

  // --- Routes ---

  app.get('/api/health', (context) => {
    return context.json({ ok: true, service: 'zuno-server' });
  });

  // --- Error handling ---

  app.notFound((context) => {
    return context.json({ error: 'Not found' }, 404);
  });

  app.onError((error, context) => {
    console.error('Unhandled server error:', error);
    return context.json({ error: 'Internal server error' }, 500);
  });

  return app;
}

export const app = createApp();
