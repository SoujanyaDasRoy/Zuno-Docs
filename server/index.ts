import { serve } from '@hono/node-server';
import { app } from './app.ts';
import { disconnectDb } from './db.ts';

const DEFAULT_PORT = 5281;

function readPort(raw: string | undefined): number {
  if (!raw) return DEFAULT_PORT;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT "${raw}". Expected a whole number between 1 and 65535.`);
  }
  return parsed;
}

const port = readPort(process.env.PORT);

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Zuno server listening on http://localhost:${info.port}`);
});

function shutdown() {
  server.close(() => {
    void disconnectDb().finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
