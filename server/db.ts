import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

/**
 * The only backend file that talks to PostgreSQL via Prisma.
 * Mirror of `src/library/disk.ts` on the frontend: swapping the database layer later touches only this file.
 */
// Reused across requests so we don't open a new database pool on every call.
let client: PrismaClient | undefined;

export type Database = PrismaClient;

export function getDb(): PrismaClient {
  if (client) return client;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and start PostgreSQL with docker compose up -d.');
  }

  client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  return client;
}

export async function disconnectDb() {
  if (!client) return;

  await client.$disconnect();
  client = undefined;
}

// --- Starter smoke-test queries (notes table) ---

export type NoteRecord = {
  id: number;
  text: string;
  createdAt: Date;
};

export function listNotes(): Promise<NoteRecord[]> {
  return getDb().note.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export function addNote(text: string): Promise<NoteRecord> {
  return getDb().note.create({
    data: { text },
  });
}

// --- 0.1 Sign-In & Sessions (never expose `Session.token` or OAuth secrets) ---

export type SessionRecord = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
};

export async function listUserProviderIds(userId: string): Promise<string[]> {
  const rows = await getDb().account.findMany({
    where: { userId },
    select: { providerId: true },
    orderBy: { createdAt: 'asc' },
  });

  return rows.map((row) => row.providerId);
}

export function listUserSessions(userId: string): Promise<SessionRecord[]> {
  return getDb().session.findMany({
    where: {
      userId,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      ipAddress: true,
      userAgent: true,
      createdAt: true,
      updatedAt: true,
      expiresAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });
}

// Always check `userId` in the query so one user can never revoke another user's device.
export async function deleteUserSession(userId: string, sessionId: string): Promise<boolean> {
  const result = await getDb().session.deleteMany({
    where: { id: sessionId, userId },
  });

  return result.count > 0;
}

export async function deleteAllUserSessions(userId: string): Promise<number> {
  const result = await getDb().session.deleteMany({
    where: { userId },
  });

  return result.count;
}
