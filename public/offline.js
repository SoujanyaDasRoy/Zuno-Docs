/**
 * Lets Zuno open without internet. The browser runs this beside the pages (a "service worker") and asks it for every file.
 * vite.config.ts writes `version` and `files` above this when it builds Zuno. It isn't used while developing.
 */
const home = registration.scope;

// Keeps every file of this version. If one doesn't come, none is kept, and the browser tries again later.
addEventListener('install', (event) =>
  event.waitUntil(caches.open(`zuno-${version}`).then((store) => store.addAll(files.map((file) => new Request(new URL(file, home).href, { cache: 'reload' }))))),
);

// Runs once no tab uses the version before this one any more. Until then its files stay, because those tabs still need them.
addEventListener('activate', (event) =>
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith('zuno-') && name !== `zuno-${version}`).map((name) => caches.delete(name)))),
  ),
);

addEventListener('fetch', (event) => {
  const { request } = event;
  // Accounts and other websites are none of its business.
  if (request.method !== 'GET' || !request.url.startsWith(home) || request.url.startsWith(`${home}api/`)) return;
  event.respondWith(request.mode === 'navigate' ? newest(request) : kept(request).then((file) => file ?? fetch(request)));
});

const kept = (request) => caches.match(request, { ignoreSearch: true });

/** A page comes from the internet if that answers, so nobody gets stuck on an old Zuno. The page then names the files it needs. */
async function newest(request) {
  const file = await kept(request);
  if (!file) return fetch(request);
  const answer = fetch(request).then((answer) => (answer.status < 500 ? answer : file));
  // Some connections never answer. Three seconds is long enough to look at an empty page.
  const late = new Promise((done) => setTimeout(done, 3000, file));
  return Promise.race([answer, late]).catch(() => file);
}
