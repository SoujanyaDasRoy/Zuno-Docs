import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { after, describe, test } from 'node:test';
import { createApp } from '../app.ts';
import { disconnectDb, getDb } from '../db.ts';
import { createAuth } from './auth.ts';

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
  const unusedDb = {} as ReturnType<typeof getDb>;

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
  const unusedDb = {} as ReturnType<typeof getDb>;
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
  assert.equal(auth.options.advanced?.defaultCookieAttributes?.httpOnly, true);
  assert.equal(auth.options.advanced?.defaultCookieAttributes?.sameSite, 'lax');
});

test('createApp forwards /api/auth/* requests to the auth handler', async () => {
  let calledPath = '';

  const app = createApp({
    listNotes: async () => [],
    addNote: async () => {
      throw new Error('not used');
    },
    handleAuth: async (request) => {
      calledPath = new URL(request.url).pathname;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });

  const response = await app.request('/api/auth/ok');
  assert.equal(response.status, 200);
  assert.equal(calledPath, '/api/auth/ok');
});

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe('auth integration against PostgreSQL', { skip: !hasDatabase }, () => {
  const createdUserIds: string[] = [];
  const createdRateLimitKeys: string[] = [];

  function makeTestApp() {
    const auth = createAuth(TEST_ENV, getDb());
    return createApp({
      listNotes: async () => [],
      addNote: async () => {
        throw new Error('not used');
      },
      handleAuth: (request) => auth.handler(request),
    });
  }

  async function seedUserWithSession(label: string, overrides?: { createdAt?: Date; updatedAt?: Date; expiresAt?: Date }) {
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

    await db.session.create({
      data: {
        id: sessionId,
        userId,
        token,
        createdAt: overrides?.createdAt ?? now,
        updatedAt: overrides?.updatedAt ?? now,
        expiresAt: overrides?.expiresAt ?? thirtyDaysLater,
        ipAddress: '127.0.0.1',
        userAgent: 'TestBrowser/1.0',
      },
    });

    const cookie = `zuno.session_token=${signCookieValue(token, TEST_SECRET)}`;
    return { userId, token, cookie };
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

  test('unauthenticated and tampered cookies return no user', async () => {
    const app = makeTestApp();

    const noCookie = await app.request('/api/auth/get-session');
    assert.equal(noCookie.status, 200);
    assert.equal(await noCookie.json(), null);

    const badCookie = await app.request('/api/auth/get-session', {
      headers: { cookie: 'zuno.session_token=fake-token.bad-signature' },
    });
    assert.equal(badCookie.status, 200);
    assert.equal(await badCookie.json(), null);
  });

  test('valid session returns the user and revoking it blocks the next request immediately', async () => {
    const app = makeTestApp();
    const { userId, token, cookie } = await seedUserWithSession('Alice');

    const before = await app.request('/api/auth/get-session', {
      headers: { cookie },
    });
    assert.equal(before.status, 200);
    const beforeData = (await before.json()) as { user: { id: string } } | null;
    assert.equal(beforeData?.user.id, userId);

    const revoke = await app.request('/api/auth/revoke-session', {
      method: 'POST',
      headers: {
        cookie,
        origin: 'http://localhost:5280',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });
    assert.equal(revoke.status, 200);

    // Proves cookieCache stays disabled: the very next request must be rejected.
    const afterRevoke = await app.request('/api/auth/get-session', {
      headers: { cookie },
    });
    assert.equal(afterRevoke.status, 200);
    assert.equal(await afterRevoke.json(), null);
  });

  test('user B cannot revoke user A session', async () => {
    const app = makeTestApp();
    const userA = await seedUserWithSession('Alice');
    const userB = await seedUserWithSession('Bob');

    const attack = await app.request('/api/auth/revoke-session', {
      method: 'POST',
      headers: {
        cookie: userB.cookie,
        origin: 'http://localhost:5280',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ token: userA.token }),
    });
    assert.equal(attack.status, 200);

    // User A must still be signed in.
    const stillValid = await app.request('/api/auth/get-session', {
      headers: { cookie: userA.cookie },
    });
    const data = (await stillValid.json()) as { user: { id: string } } | null;
    assert.equal(data?.user.id, userA.userId);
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

    const response = await app.request('/api/auth/get-session', {
      headers: { cookie: oldSession.cookie },
    });

    assert.equal(response.status, 401);
  });

  test('rate limiter blocks rapid /api/auth/sign-in/* bursts with 429', async () => {
    const app = makeTestApp();
    // Local app.request() has no trusted proxy configured, so Better Auth uses the shared path bucket.
    createdRateLimitKeys.push(':/sign-in/social');

    await getDb().rateLimit.deleteMany({
      where: { key: { in: createdRateLimitKeys } },
    });

    let saw429 = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      const response = await app.request('/api/auth/sign-in/social', {
        method: 'POST',
        headers: {
          origin: 'http://localhost:5280',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ provider: 'google' }),
      });

      if (response.status === 429) {
        saw429 = true;
        break;
      }
    }

    assert.equal(saw429, true, 'Expected rate limiter to return 429 after 10 rapid attempts');
  });
});
