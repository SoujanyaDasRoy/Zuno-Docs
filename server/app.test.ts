import assert from 'node:assert/strict';
import { test } from 'node:test';
import { app, createApp } from './app.ts';

test('GET /api/health confirms the server is up', async () => {
  const response = await app.request('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'zuno-server' });
});

test('unknown routes return a JSON 404 response', async () => {
  const response = await app.request('/api/does-not-exist');

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Not found' });
});

test('unexpected errors return a generic JSON 500 without leaking details', async () => {
  const testApp = createApp();
  testApp.get('/api/test-error', () => {
    throw new Error('sensitive internal detail');
  });

  const originalError = console.error;
  console.error = () => {};
  try {
    const response = await testApp.request('/api/test-error');

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'Internal server error' });
  } finally {
    console.error = originalError;
  }
});
