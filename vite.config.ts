import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, runnerImport, type IndexHtmlTransformContext } from 'vite';

// The browser keeps documents per address. A port that moved would look like lost documents, so it is fixed.
const preview = { port: 5280, strictPort: true };

// Forward `/api` calls to the backend server in dev so browser cookies stay on one origin.
const server = {
  port: 5280,
  strictPort: true,
  proxy: { '/api': 'http://localhost:5281' },
};

// Each page is a folder with an index.html: the home page, the app, signing in or up, and the small print. 404.html is for addresses that don't exist.
const pages = ['.', 'app', 'sign-in', 'sign-up', 'privacy', 'terms'].map((folder) => `${folder}/index.html`);
const build = { rolldownOptions: { input: [...pages, '404.html'] } };

/** Writes the finished HTML of the React parts into the public pages, so their words are there for search engines and before any script runs. */
const written = {
  name: 'written',
  transformIndexHtml: {
    order: 'pre' as const,
    async handler(html: string, { server }: IndexHtmlTransformContext) {
      if (!html.includes('<!--write:')) return html;
      const file = '/src/site/write.tsx';
      const { write } = server
        ? ((await server.ssrLoadModule(file)) as typeof import('./src/site/write.tsx'))
        : (await runnerImport<typeof import('./src/site/write.tsx')>(file, { configFile: false })).module;
      return html.replace(/<!--write:(\w+)-->/g, (_, part) => write[part]());
    },
  },
};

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
    // One file that can't be fetched would stop them all, and an address for "not found" never can. The recordings are too big to keep.
    const paths = globSync('dist/**/*.*').map((path) => path.replaceAll('\\', '/')).filter((path) => path !== script && path !== 'dist/404.html' && !path.endsWith('.mp4')).sort();
    // A page is kept under the address people use: `app/` and not `app/index.html`.
    const files = paths.map((path) => path.slice(5).replace(/index\.html$/, '') || './');
    const version = createHash('sha256');
    for (const path of [...paths, script]) version.update(path).update(readFileSync(path));
    const list = `const version = '${version.digest('hex').slice(0, 12)}';\nconst files = ${JSON.stringify(files)};\n`;
    writeFileSync(script, list + readFileSync(script, 'utf8'));
  },
};

export default defineConfig({ plugins: [react(), written, sharing, offline], base: './', build, server, preview });
