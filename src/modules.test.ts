import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** What each module may use. This rule keeps one app from becoming one tangle. docs/engineering/architecture.md explains it. */
const screens = ['home', 'editor', 'assets', 'search', 'share', 'settings'];
const may: Record<string, string[]> = {
  ui: [],
  library: [],
  ...Object.fromEntries(screens.map((name) => [name, ['ui', 'library']])),
  app: ['ui', 'library', ...screens],
  // The public pages: home, and signing in or up.
  site: ['ui', 'library'],
};

test('each module uses only the modules it is allowed to', () => {
  const wrong: string[] = [];
  for (const file of readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' })) {
    const [from, ...rest] = file.split(/[\\/]/);
    if (!rest.length || !/\.tsx?$/.test(file)) continue;
    assert.ok(may[from], `“${from}” is a new module. Say here what it may use.`);
    for (const [, to] of readFileSync(join(import.meta.dirname, file), 'utf8').matchAll(/['"]\.\.\/(\w+)\/\w/g)) {
      if (to !== from && !may[from].includes(to)) wrong.push(`${from}/${rest.join('/')} uses ${to}`);
    }
  }
  assert.deepEqual(wrong, []);
});
