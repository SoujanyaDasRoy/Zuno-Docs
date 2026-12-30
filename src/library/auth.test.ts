import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { startSignIn } from './auth.ts';
import { changeYou, checkAccount, deleteAccount, library, signOut, signOutOfAll } from './library.ts';
import { me } from './people.ts';

const app = 'https://zuno.test/app/';
const failed = 'https://zuno.test/sign-in/?with=github';

/** Stands in for Zuno's server and for the browser's address bar. */
function browser(answer: () => Response) {
  const asked: unknown[] = [];
  const went: string[] = [];
  mock.method(globalThis, 'fetch', async (address: string, { body }: { body: string }) => {
    asked.push([address, JSON.parse(body)]);
    return answer();
  });
  Object.defineProperty(globalThis, 'location', { configurable: true, value: { assign: (address: string) => went.push(address) } });
  // It says in the console why something failed. Not here.
  mock.method(console, 'error', () => {});
  return { asked, went };
}
afterEach(() => mock.restoreAll());

test('signing in sends you on to the provider, and says where to go back to afterwards', async () => {
  const { asked, went } = browser(() => Response.json({ url: 'https://github.com/login/oauth/authorize?state=1', redirect: true }));

  assert.equal(await startSignIn('github', app, failed), undefined);
  assert.deepEqual(asked, [['/api/auth/sign-in/social', { provider: 'github', callbackURL: app, errorCallbackURL: failed }]]);
  assert.deepEqual(went, ['https://github.com/login/oauth/authorize?state=1']);
});

test('when signing in can’t start, it says why and you stay on the page', async () => {
  const refusals: [string, () => Response][] = [
    ['not_set_up', () => Response.json({ code: 'PROVIDER_NOT_FOUND' }, { status: 404 })],
    ['too_many', () => Response.json({ message: 'Too many requests.' }, { status: 429 })],
    ['no_server', () => Response.json({ error: 'Internal server error' }, { status: 500 })],
    // Without the server, a web host may answer any address with a page of its own.
    ['no_server', () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })],
    ['no_server', () => new Response('<!doctype html>', { status: 404, headers: { 'content-type': 'text/html' } })],
    [
      'no_server',
      () => {
        throw new TypeError('Failed to fetch');
      },
    ],
  ];

  for (const [why, answer] of refusals) {
    const { went } = browser(answer);
    assert.equal(await startSignIn('github', app, failed), why);
    assert.deepEqual(went, []);
    mock.restoreAll();
  }
});

const nila = { id: 'n1', name: 'Nila Berg', email: 'nila@example.org', image: 'https://example.org/nila.png' };
const signedIn = () => Response.json({ user: nila, providers: ['github'] });
const signedOut = () => Response.json({ error: 'Please sign in.' }, { status: 401 });
const broken = () => Response.json({ error: 'Internal server error' }, { status: 500 });

/** Stands in for Zuno's server: one answer about who you are, and one to signing out. */
function server(who: () => Response | Promise<Response>, out = () => Response.json({ success: true })) {
  mock.restoreAll();
  mock.method(globalThis, 'fetch', async (address: string) => (address === '/api/me' ? who() : out()));
}
/** Stands in for the browser's own small storage. */
const storage = (value: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value });
const you = () => library().people[me];

test('you are the account you signed in with, and each account keeps what you chose in Settings', async () => {
  // From before there were accounts, when everyone was the made-up Asha Rao.
  const kept = new Map([['zuno.you', '{"name":"Asha Rao","initials":"AR","hue":"blue"}']]);
  storage({ getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: (key) => void kept.delete(key) });

  server(signedIn);
  await checkAccount();
  assert.deepEqual(library().account, { id: 'n1', name: 'Nila Berg', email: 'nila@example.org', picture: nila.image, provider: 'github' });
  assert.deepEqual(you(), { name: 'Nila Berg', initials: 'NB', hue: 'green', picture: nila.image });
  // The sign-in page marks the button you used last time.
  assert.equal(kept.get('zuno.with'), '"github"');
  changeYou({ hue: 'pink' });

  server(signedOut);
  await checkAccount();
  assert.equal(library().account, null);
  assert.deepEqual([you().name, you().hue, you().picture], ['You', 'blue', undefined]);

  server(signedIn);
  await checkAccount();
  assert.deepEqual([you().name, you().hue], ['Nila Berg', 'pink']);

  // Without an answer from the server, you are who you were.
  server(broken);
  await checkAccount();
  assert.equal(library().account?.email, 'nila@example.org');
});

test('a server that never answers counts as no answer, so nobody waits in front of an empty page', async () => {
  server(signedIn);
  await checkAccount();
  mock.restoreAll();
  mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());
  mock.method(globalThis, 'fetch', (_: string, { signal }: { signal?: AbortSignal }) => new Promise((_, no) => signal?.aborted && no(signal.reason)));
  let done = false;
  void checkAccount().then(() => (done = true));
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(done);
  assert.equal(library().account?.id, 'n1');
});

test('signing out only counts once the server has done it', async () => {
  server(signedIn, broken);
  await checkAccount();
  await assert.rejects(signOut());
  assert.equal(library().account?.email, 'nila@example.org');

  // An answer that was still on its way when you signed out doesn't bring you back.
  let answer = (_: Response) => {};
  server(() => new Promise<Response>((done) => (answer = done)));
  const late = checkAccount();
  await signOut();
  answer(signedIn());
  await late;
  assert.equal(library().account, null);
  assert.equal(you().name, 'You');
});

test('signing out everywhere signs you out here too, but only once the server has done it', async () => {
  server(signedIn, broken);
  await checkAccount();
  await assert.rejects(signOutOfAll());
  assert.equal(library().account?.id, 'n1');

  server(signedIn);
  await signOutOfAll();
  assert.equal(library().account, null);
});

test('a deleted account leaves nothing of itself in this browser, and one that needs a new sign-in first stays', async () => {
  const kept = new Map<string, string>();
  storage({ getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: (key) => void kept.delete(key) });
  server(signedIn, () => Response.json({ code: 'SESSION_EXPIRED' }, { status: 400 }));
  await checkAccount();
  changeYou({ hue: 'pink' });
  assert.equal(await deleteAccount(), 'needs-fresh-login');
  assert.equal(library().account?.id, 'n1');

  server(signedIn, broken);
  await assert.rejects(deleteAccount());
  assert.equal(library().account?.id, 'n1');

  server(signedIn);
  assert.equal(await deleteAccount(), 'deleted');
  assert.equal(library().account, null);
  assert.ok(![...kept].flat().some((text) => /n1|nila/i.test(text)));
});

test('your choices hold until the page closes, even in a browser that blocks storage', async () => {
  const no = () => {
    throw new Error('Blocked');
  };
  storage({ getItem: no, setItem: no, removeItem: no });
  server(signedIn);
  await checkAccount();
  changeYou({ name: 'Captain' });
  changeYou({ hue: 'violet' });
  assert.deepEqual([you().name, you().initials, you().hue], ['Captain', 'C', 'violet']);
});
