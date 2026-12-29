import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

type Answer = { status: number; body: string };
const home = 'https://zuno.test/';

/** A browser with a store of files, and an internet that can go away. */
function browser() {
  const web = new Map<string, Answer>();
  const caches = new Map<string, Map<string, Answer>>();
  const heard: Record<string, (event: object) => void> = {};
  const state = { online: true, hangs: false };
  const plain = (url: string) => url.split('?')[0];

  const fetch = async (request: { url: string }) => {
    if (state.hangs) await new Promise(() => {});
    const answer = state.online && web.get(plain(request.url));
    if (!answer) throw new TypeError('Failed to fetch');
    return answer;
  };
  const world = {
    URL,
    setTimeout,
    fetch,
    Request: class {
      url: string;
      constructor(url: string) {
        this.url = new URL(url, home).href;
      }
    },
    registration: { scope: home },
    addEventListener: (name: string, f: (event: object) => void) => (heard[name] = f),
    caches: {
      keys: async () => [...caches.keys()],
      delete: async (name: string) => caches.delete(name),
      open: async (name: string) => {
        const files = caches.get(name) ?? new Map<string, Answer>();
        caches.set(name, files);
        return { addAll: async (all: { url: string }[]) => Promise.all(all.map(async (r) => files.set(r.url, await fetch(r)))) };
      },
      match: async (request: { url: string }) => [...caches.values()].map((files) => files.get(plain(request.url))).find(Boolean),
    },
  };
  const script = readFileSync(new URL('../../public/offline.js', import.meta.url), 'utf8');

  return {
    web,
    caches,
    state,
    /** Puts a version online and lets the browser install it. */
    async install(version: string, files: Record<string, string>) {
      web.clear();
      for (const [name, body] of Object.entries(files)) web.set(home + name, { status: 200, body });
      runInNewContext(`const version = ${JSON.stringify(version)}, files = ${JSON.stringify(Object.keys(files))};\n${script}`, { ...world });
      await this.tell('install');
    },
    async tell(name: string) {
      let done: unknown;
      heard[name]({ waitUntil: (work: unknown) => (done = work) });
      await done;
    },
    /** What the page gets when it asks for a file. Undefined when Zuno leaves that to the browser. */
    async ask(name: string, more: object = {}) {
      let answer: Promise<Answer> | undefined;
      heard.fetch({ request: { url: new URL(name, home).href, method: 'GET', mode: name.split('?')[0].endsWith('/') ? 'navigate' : 'no-cors', ...more }, respondWith: (a: Promise<Answer>) => (answer = a) });
      return (await answer)?.body;
    },
  };
}

test('Zuno opens without internet, once it has been open with it', async () => {
  const b = browser();
  await b.install('1', { 'app/': 'page 1', 'assets/main-1.js': 'code 1' });
  b.state.online = false;
  assert.equal(await b.ask('app/'), 'page 1');
  assert.equal(await b.ask('app/?from=home'), 'page 1');
  assert.equal(await b.ask('assets/main-1.js'), 'code 1');
  await assert.rejects(b.ask('nothing/'));
});

test('with internet you always get the newest page, and a tab with the old one keeps its parts', async () => {
  const b = browser();
  await b.install('1', { 'app/': 'page 1', 'assets/main-1.js': 'code 1', 'assets/part-1.js': 'part 1' });
  await b.install('2', { 'app/': 'page 2', 'assets/main-2.js': 'code 2' });
  assert.equal(await b.ask('app/'), 'page 2');
  assert.equal(await b.ask('assets/part-1.js'), 'part 1');
  // The old tabs are closed, so the new version takes over and the old files go.
  b.caches.set('of something else', new Map());
  await b.tell('activate');
  assert.deepEqual([...b.caches.keys()], ['zuno-2', 'of something else']);
  b.state.online = false;
  assert.equal(await b.ask('app/'), 'page 2');
});

test('a connection that never answers holds up the page for three seconds, and the rest not at all', async () => {
  const b = browser();
  await b.install('1', { 'app/': 'page 1', 'early.js': 'first' });
  b.state.hangs = true;
  const start = Date.now();
  assert.equal(await b.ask('early.js'), 'first');
  assert.ok(Date.now() - start < 1000);
  assert.equal(await b.ask('app/'), 'page 1');
  assert.ok(Date.now() - start < 4000);
});

test('accounts, other websites and pictures from the web are never kept or answered from the store', async () => {
  const b = browser();
  await b.install('1', { 'app/': 'page 1' });
  b.web.set(home + 'api/me', { status: 200, body: 'Asha' });
  assert.equal(await b.ask('api/me'), undefined);
  assert.equal(await b.ask('app/', { method: 'HEAD' }), undefined);
  assert.equal(await b.ask('https://other.test/picture.png'), undefined);
});

test('a server that is down counts as no internet, but a page that is gone is gone', async () => {
  const b = browser();
  await b.install('1', { 'app/': 'page 1', 'sign-in/': 'sign in' });
  b.web.set(home + 'app/', { status: 503, body: 'down' });
  b.web.set(home + 'sign-in/', { status: 404, body: 'gone' });
  assert.equal(await b.ask('app/'), 'page 1');
  assert.equal(await b.ask('sign-in/'), 'gone');
});
