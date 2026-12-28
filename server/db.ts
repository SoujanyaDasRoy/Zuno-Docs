import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

/**
 * The only backend file that talks to PostgreSQL via Prisma.
 * Mirror of `src/library/disk.ts` on the frontend: swapping the database layer later touches only this file.
 */
let client: PrismaClient | undefined;

export function getDb(): PrismaClient {
  if (client) return client;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and start PostgreSQL with docker compose up -d.');
  }

  client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  return client;
}

export async function disconnectDb() {
  if (!client) return;
  await client.$disconnect();
  client = undefined;
}

// --- Starter smoke-test queries (notes table) ---

export type NoteRecord = { id: number; text: string; createdAt: Date };

export const listNotes = (): Promise<NoteRecord[]> =>
  getDb().note.findMany({ orderBy: { createdAt: 'desc' } });

export const addNote = (text: string): Promise<NoteRecord> =>
  getDb().note.create({ data: { text } });
