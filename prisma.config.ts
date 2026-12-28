import { existsSync } from 'node:fs';
import { defineConfig, env } from 'prisma/config';

// Load local `.env` with Node 24's built-in loader (no extra dotenv package needed).
// Skipped in Docker/CI, where environment variables are injected directly.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
