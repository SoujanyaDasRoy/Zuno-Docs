import { serve } from '@hono/node-server';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { after, describe, test } from 'node:test';
import { createApp } from '../app.ts';
import { disconnectDb, getDb, type Database } from '../db.ts';
import { createAuth, formatDeviceLabel, readSignedInSession, withClientIpHeader } from './auth.ts';

// Load local `.env` when running via `npm test` directly, matching prisma.config.ts.
if (!process.env.DATABASE_URL && existsSync('.env')) {
  process.loadEnvFile('.env');
}

const TEST_SECRET = '0123456789abcdef0123456789abcdef';
const TEST_ENV = {
  BETTER_AUTH_SECRET: TEST_SECRET,
  BETTER_AUTH_URL: 'http://localhost:5281',
  FRONTEND_URL: 'http://localhost:5280',
  GOOGLE_CLIENT_ID: 'test-google-id',
  GOOGLE_CLIENT_SECRET: 'test-google-secret',
  GITHUB_CLIENT_ID: 'test-gh-id',
  GITHUB_CLIENT_SECRET: 'test-gh-secret',
  DISCORD_CLIENT_ID: 'test-discord-id',
  DISCORD_CLIENT_SECRET: 'test-discord-secret',
};

function signCookieValue(value: string, secret: string): string {
  const sig = createHmac('sha256', secret).update(value).digest('base64');
  return encodeURIComponent(`${value}.${sig}`);
}

test('createAuth rejects a missing or short BETTER_AUTH_SECRET', () => {
  const unusedDb = {} as Database;

  assert.throws(
    () => createAuth({ BETTER_AUTH_SECRET: '' }, unusedDb),
    /at least 32 random characters/,
  );

  assert.throws(
    () => createAuth({ BETTER_AUTH_SECRET: 'too-short' }, unusedDb),
    /at least 32 random characters/,
  );
});

test('createAuth locks down scopes, telemetry, cookie cache, and account linking', () => {
  const unusedDb = {} as Database;
  const auth = createAuth(TEST_ENV, unusedDb);

  assert.equal(auth.options.telemetry?.enabled, false);
  assert.equal(auth.options.session?.cookieCache?.enabled, false);
  assert.equal(auth.options.account?.encryptOAuthTokens, true);
  assert.equal(auth.options.account?.skipStateCookieCheck, false);
  assert.equal(auth.options.account?.accountLinking?.enabled, false);
  assert.equal(auth.options.account?.accountLinking?.disableImplicitLinking, true);
  assert.equal(auth.options.user?.deleteUser?.enabled, true);

  assert.deepEqual(Object.keys(auth.options.socialProviders ?? {}), ['google', 'github', 'discord']);
  assert.equal(auth.options.socialProviders?.google?.includeGrantedScopes, false);
  assert.equal(auth.options.socialProviders?.github?.clientId, 'test-gh-id');
  assert.equal(auth.options.socialProviders?.discord?.clientId, 'test-discord-id');
  assert.deepEqual(auth.options.advanced?.ipAddress?.ipAddressHeaders, ['x-zuno-client-ip']);
  assert.equal(auth.options.advanced?.defaultCookieAttributes?.httpOnly, true);
  assert.equal(auth.options.advanced?.defaultCookieAttributes?.sameSite, 'lax');
});

// Happens when someone needs more than ten minutes at Google, or opens the same return address twice.
test('a sign-in the server no longer knows ends on Zuno’s own page, not on Better Auth’s', async () => {
  const auth = betterAuth({
    ...createAuth(TEST_ENV, {} as Database).options,
    database: memoryAdapter({ verification: [], rateLimit: [] }),
    logger: { disabled: true },
  });

  const response = await auth.handler(
    new Request('http://localhost:5281/api/auth/callback/google?code=made-up&state=forgotten'),
  );

  assert.equal(response.headers.get('location'), 'http://localhost:5280/sign-in/?error=state_mismatch');
});

test('formatDeviceLabel turns browser User-Agent strings into plain labels', () => {
  assert.equal(formatDeviceLabel(null), 'Unknown device');
  assert.equal(
    formatDeviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36'),
    'Chrome on Windows',
  );
  assert.equal(
    formatDeviceLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'),
    'Edge on macOS',
  );
  assert.equal(
    formatDeviceLabel('Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0'),
    'Firefox on Linux',
  );
});

test('withClientIpHeader prevents spoofing x-zuno-client-ip', () => {
  const spoofed = new Request('http://localhost:5281/api/auth/ok', {
    headers: { 'x-zuno-client-ip': '1.2.3.4' },
  });

  assert.equal(withClientIpHeader(spoofed, '127.0.0.1').headers.get('x-zuno-client-ip'), '127.0.0.1');
  assert.equal(withClientIpHeader(spoofed, '').headers.get('x-zuno-client-ip'), null);
});

test('createApp forwards /api/auth/* but blocks built-in session JSON endpoints with 404', async () => {
  let calledPath = '';

  const app = createApp({
    handleAuth: async (request) => {
      calledPath = new URL(request.url).pathname;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });

  const okResponse = await app.request('/api/auth/ok');
  assert.equal(okResponse.status, 200);
  assert.equal(calledPath, '/api/auth/ok');

  for (const blocked of ['/api/auth/get-session', '/api/auth/get-session/', '/api/auth/list-sessions']) {
    const res = await app.request(blocked);
    assert.equal(res.status, 404);
  }
});

test('CORS allows trusted frontend origin with credentials and rejects unknown origins', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5280', 'http://localhost:5281'],
  });

  const preflightOk = await app.request('/api/sessions/123', {
    method: 'OPTIONS',
    headers: {
      origin: 'http://localhost:5280',
      'access-control-request-method': 'DELETE',
    },
  });
  assert.equal(preflightOk.status, 204);
  assert.equal(preflightOk.headers.get('access-control-allow-origin'), 'http://localhost:5280');
  assert.equal(preflightOk.headers.get('access-control-allow-credentials'), 'true');

  const getOk = await app.request('/api/health', {
    headers: { origin: 'http://localhost:5280' },
  });
  assert.equal(getOk.headers.get('access-control-allow-origin'), 'http://localhost:5280');
  assert.equal(getOk.headers.get('access-control-allow-credentials'), 'true');

  const evilRes = await app.request('/api/health', {
    headers: { origin: 'https://evil.example' },
  });
  assert.equal(evilRes.headers.get('access-control-allow-origin'), null);
});

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe('auth integration against PostgreSQL', { skip: !hasDatabase }, () => {
  const createdUserIds: string[] = [];
  const createdRateLimitKeys: string[] = [];

  function makeTestApp() {
    const auth = createAuth(TEST_ENV, getDb());
    return createApp({
      handleAuth: (request) => auth.handler(request),
      getSession: (headers) => readSignedInSession(headers, auth),
    });
  }

  async function seedUserWithSession(
    label: string,
    overrides?: { createdAt?: Date; updatedAt?: Date; expiresAt?: Date; providerId?: string },
  ) {
    const db = getDb();
    const suffix = randomBytes(6).toString('hex');
    const userId = `auth-test-user-${suffix}`;
    const sessionId = `auth-test-sess-${suffix}`;
    const token = randomBytes(24).toString('hex');
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    await db.user.create({
      data: {
        id: userId,
        name: label,
        email: `${userId}@example.test`,
        emailVerified: true,
      },
    });
    createdUserIds.push(userId);

    if (overrides?.providerId) {
      await db.account.create({
        data: {
          id: `auth-test-acct-${suffix}`,
          userId,
          providerId: overrides.providerId,
          accountId: `prov-${suffix}`,
        },
      });
    }

    await db.session.create({
      data: {
        id: sessionId,
        userId,
        token,
        createdAt: overrides?.createdAt ?? now,
        updatedAt: overrides?.updatedAt ?? now,
        expiresAt: overrides?.expiresAt ?? thirtyDaysLater,
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36',
      },
    });

    const cookie = `zuno.session_token=${signCookieValue(token, TEST_SECRET)}`;
    return { userId, sessionId, token, cookie };
  }

  async function addExtraSession(userId: string) {
    const db = getDb();
    const suffix = randomBytes(6).toString('hex');
    const sessionId = `auth-test-sess-${suffix}`;
    const token = randomBytes(24).toString('hex');
    const thirtyDaysLater = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db.session.create({
      data: {
        id: sessionId,
        userId,
        token,
        expiresAt: thirtyDaysLater,
        ipAddress: '127.0.0.2',
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0',
      },
    });

    return { sessionId, cookie: `zuno.session_token=${signCookieValue(token, TEST_SECRET)}` };
  }

  after(async () => {
    const db = getDb();
    if (createdUserIds.length > 0) {
      await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdRateLimitKeys.length > 0) {
      await db.rateLimit.deleteMany({ where: { key: { in: createdRateLimitKeys } } });
    }
    await disconnectDb();
  });

  test('unauthenticated and tampered cookies return 401 on /api/me and /api/sessions', async () => {
    const app = makeTestApp();

    for (const path of ['/api/me', '/api/sessions']) {
      const noCookie = await app.request(path);
      assert.equal(noCookie.status, 401);

      const badCookie = await app.request(path, {
        headers: { cookie: 'zuno.session_token=fake-token.bad-signature' },
      });
      assert.equal(badCookie.status, 401);
    }
  });

  test('/api/me and /api/sessions return safe fields and never expose session.token', async () => {
    const app = makeTestApp();
    const { userId, sessionId, token, cookie } = await seedUserWithSession('Alice', { providerId: 'google' });

    const meRes = await app.request('/api/me', { headers: { cookie } });
    assert.equal(meRes.status, 200);
    const meRaw = await meRes.text();
    assert.equal(meRaw.includes(token), false, 'session.token leaked in /api/me JSON');
    const me = JSON.parse(meRaw) as { user: { id: string; name: string }; providers: string[] };
    assert.equal(me.user.id, userId);
    assert.equal(me.user.name, 'Alice');
    assert.deepEqual(me.providers, ['google']);

    const listRes = await app.request('/api/sessions', { headers: { cookie } });
    assert.equal(listRes.status, 200);
    const listRaw = await listRes.text();
    assert.equal(listRaw.includes(token), false, 'session.token leaked in /api/sessions JSON');
    const listed = JSON.parse(listRaw) as {
      sessions: { id: string; device: string; ipAddress: string; isCurrent: boolean }[];
    };
    assert.equal(listed.sessions.length, 1);
    assert.equal(listed.sessions[0].id, sessionId);
    assert.equal(listed.sessions[0].device, 'Chrome on Windows');
    assert.equal(listed.sessions[0].ipAddress, '127.0.0.1');
    assert.equal(listed.sessions[0].isCurrent, true);
  });

  test('DELETE /api/sessions/:id kicks out that device immediately and clears current cookie', async () => {
    const app = makeTestApp();
    const { sessionId, cookie } = await seedUserWithSession('Alice');

    const del = await app.request(`/api/sessions/${sessionId}`, {
      method: 'DELETE',
      headers: { cookie, origin: 'http://localhost:5280' },
    });
    assert.equal(del.status, 200);
    assert.ok(del.headers.get('set-cookie')?.includes('Max-Age=0'));

    // Proves cookieCache stays disabled: the very next request must fail immediately.
    const next = await app.request('/api/me', { headers: { cookie } });
    assert.equal(next.status, 401);
  });

  test('DELETE /api/sessions/:id blocks user B from revoking user A and blocks foreign Origin', async () => {
    const app = makeTestApp();
    const userA = await seedUserWithSession('Alice');
    const userB = await seedUserWithSession('Bob');

    const crossUser = await app.request(`/api/sessions/${userA.sessionId}`, {
      method: 'DELETE',
      headers: { cookie: userB.cookie, origin: 'http://localhost:5280' },
    });
    assert.equal(crossUser.status, 404);

    const foreignOrigin = await app.request(`/api/sessions/${userA.sessionId}`, {
      method: 'DELETE',
      headers: { cookie: userA.cookie, origin: 'https://evil.example' },
    });
    assert.equal(foreignOrigin.status, 403);

    const stillSignedIn = await app.request('/api/me', { headers: { cookie: userA.cookie } });
    assert.equal(stillSignedIn.status, 200);
  });

  test('DELETE /api/sessions signs out all sessions for that user without touching other users', async () => {
    const app = makeTestApp();
    const userA1 = await seedUserWithSession('Alice');
    const userA2 = await addExtraSession(userA1.userId);
    const userB = await seedUserWithSession('Bob');

    const delAll = await app.request('/api/sessions', {
      method: 'DELETE',
      headers: { cookie: userA1.cookie, origin: 'http://localhost:5280' },
    });
    assert.equal(delAll.status, 200);
    assert.ok(delAll.headers.get('set-cookie')?.includes('Max-Age=0'));

    assert.equal((await app.request('/api/me', { headers: { cookie: userA1.cookie } })).status, 401);
    assert.equal((await app.request('/api/me', { headers: { cookie: userA2.cookie } })).status, 401);
    assert.equal((await app.request('/api/me', { headers: { cookie: userB.cookie } })).status, 200);
  });

  test('90-day hard session cap rejects refreshing sessions older than 90 days', async () => {
    const app = makeTestApp();
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    // Created 91 days ago, last refreshed 2 days ago (so updateAge triggers a refresh).
    const oldSession = await seedUserWithSession('OldSession', {
      createdAt: new Date(now - 91 * dayMs),
      updatedAt: new Date(now - 2 * dayMs),
      expiresAt: new Date(now + 28 * dayMs),
    });

    const response = await app.request('/api/me', {
      headers: { cookie: oldSession.cookie },
    });

    assert.equal(response.status, 401);
  });

  test('rate limiter uses real TCP socket IP over HTTP and blocks bursts with 429', async () => {
    const app = makeTestApp();
    const server = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' });

    try {
      await new Promise<void>((resolve) => server.once('listening', resolve));
      const { port } = server.address() as AddressInfo;
      const baseUrl = `http://127.0.0.1:${port}`;
      createdRateLimitKeys.push('127.0.0.1:/sign-in/social');

      await getDb().rateLimit.deleteMany({
        where: { key: { in: createdRateLimitKeys } },
      });

      let saw429 = false;
      for (let attempt = 0; attempt < 12; attempt++) {
        // Send a spoofed x-forwarded-for to prove the real TCP socket IP is what gets counted.
        const response = await fetch(`${baseUrl}/api/auth/sign-in/social`, {
          method: 'POST',
          headers: {
            origin: 'http://localhost:5280',
            'x-forwarded-for': `203.0.113.${attempt + 1}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ provider: 'google' }),
        });

        if (response.status === 429) {
          saw429 = true;
          break;
        }
      }

      assert.equal(saw429, true, 'Expected rate limiter to block burst by real socket IP');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('POST /api/auth/delete-user removes fresh user and cascades sessions and accounts, but rejects stale sessions', async () => {
    const app = makeTestApp();
    const db = getDb();

    const fresh = await seedUserWithSession('DeleteFresh', { providerId: 'google' });
    const freshRes = await app.request('/api/auth/delete-user', {
      method: 'POST',
      headers: {
        cookie: fresh.cookie,
        origin: 'http://localhost:5280',
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    assert.equal(freshRes.status, 200);
    assert.ok(freshRes.headers.get('set-cookie')?.includes('Max-Age=0'));

    assert.equal(await db.user.findUnique({ where: { id: fresh.userId } }), null);
    assert.equal(await db.session.count({ where: { userId: fresh.userId } }), 0);
    assert.equal(await db.account.count({ where: { userId: fresh.userId } }), 0);

    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const stale = await seedUserWithSession('DeleteStale', {
      createdAt: twoDaysAgo,
      updatedAt: twoDaysAgo,
      providerId: 'google',
    });
    const staleRes = await app.request('/api/auth/delete-user', {
      method: 'POST',
      headers: {
        cookie: stale.cookie,
        origin: 'http://localhost:5280',
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    assert.ok(staleRes.status === 400 || staleRes.status === 403);
    assert.notEqual(await db.user.findUnique({ where: { id: stale.userId } }), null);
  });
});
