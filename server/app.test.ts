import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from './app.ts';
import type { NoteRecord } from './db.ts';

// Uses an in-memory array instead of PostgreSQL so tests stay fast and isolated.
function makeTestApp() {
  const saved: NoteRecord[] = [];

  const app = createApp({
    listNotes: async () => saved,
    addNote: async (text) => {
      const note: NoteRecord = {
        id: saved.length + 1,
        text,
        createdAt: new Date('2026-12-28T06:40:00Z'),
      };
      saved.unshift(note);
      return note;
    },
  });

  return { app, saved };
}

test('GET /api/health confirms the server is up', async () => {
  const { app } = makeTestApp();
  const response = await app.request('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'zuno-server' });
});

test('POST /api/notes saves a trimmed note and GET /api/notes lists it', async () => {
  const { app } = makeTestApp();

  const created = await app.request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: '  First note  ' }),
  });
  assert.equal(created.status, 201);
  const { note } = (await created.json()) as { note: { id: number; text: string } };
  assert.equal(note.text, 'First note');

  const listed = await app.request('/api/notes');
  assert.equal(listed.status, 200);
  const { notes } = (await listed.json()) as { notes: { id: number; text: string }[] };
  assert.equal(notes.length, 1);
  assert.equal(notes[0].text, 'First note');
});

test('POST /api/notes rejects invalid JSON, empty text, and oversized text', async () => {
  const { app } = makeTestApp();

  const badJson = await app.request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{not-json',
  });
  assert.equal(badJson.status, 400);

  const empty = await app.request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: '   ' }),
  });
  assert.equal(empty.status, 400);

  const tooLong = await app.request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'a'.repeat(501) }),
  });
  assert.equal(tooLong.status, 400);
});

test('unknown routes return a JSON 404 response', async () => {
  const { app } = makeTestApp();
  const response = await app.request('/api/does-not-exist');

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Not found' });
});

test('unexpected errors return a generic JSON 500 without leaking details', async () => {
  const { app } = makeTestApp();
  app.get('/api/test-error', () => {
    throw new Error('sensitive internal detail');
  });

  // Silence expected error logging while verifying clients never receive internal error details.
  const originalError = console.error;
  console.error = () => {};

  try {
    const response = await app.request('/api/test-error');

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'Internal server error' });
  } finally {
    console.error = originalError;
  }
});
