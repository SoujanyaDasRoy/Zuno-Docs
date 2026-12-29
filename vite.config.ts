import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The browser keeps documents per address. A port that moved would look like lost documents, so it is fixed.
const preview = { port: 5280, strictPort: true };

// Forward `/api` calls to the backend server in dev so browser cookies stay on one origin.
const server = {
  port: 5280,
  strictPort: true,
  proxy: { '/api': 'http://localhost:5281' },
};

// Each page is a folder with an index.html: the home page, the app, and signing in or up. 404.html is for addresses that don't exist.
const build = { rolldownOptions: { input: ['index.html', 'app/index.html', 'sign-in/index.html', 'sign-up/index.html', '404.html'] } };

/** The picture for shared links has to be named with its whole address, so it is added once SITE says what that is, such as https://zuno.example */
const sharing = {
  name: 'sharing',
  transformIndexHtml: (html: string) =>
    process.env.SITE && html.includes('og:title') ? [{ tag: 'meta', attrs: { property: 'og:image', content: new URL('share.jpg', process.env.SITE).href } }] : [],
};

/** Tells public/offline.js which files to keep, so Zuno also opens without internet. */
const offline = {
  name: 'offline',
  apply: 'build' as const,
  closeBundle() {
    const script = 'dist/offline.js';
    // One file that can't be fetched would stop them all, and an address for "not found" never can.
    const paths = globSync('dist/**/*.*').map((path) => path.replaceAll('\\', '/')).filter((path) => path !== script && path !== 'dist/404.html').sort();
    // A page is kept under the address people use: `app/` and not `app/index.html`.
    const files = paths.map((path) => path.slice(5).replace(/index\.html$/, '') || './');
    const version = createHash('sha256');
    for (const path of [...paths, script]) version.update(path).update(readFileSync(path));
    const list = `const version = '${version.digest('hex').slice(0, 12)}';\nconst files = ${JSON.stringify(files)};\n`;
    writeFileSync(script, list + readFileSync(script, 'utf8'));
  },
};

export default defineConfig({ plugins: [react(), sharing, offline], base: './', build, server, preview });
