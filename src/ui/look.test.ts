import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInThisContext } from 'node:vm';

// Stands in for the browser: what it remembers, what the computer prefers, and the page itself.
const kept = new Map<string, string>();
const page = new Set<string>();
let computer = 'light';
let choicesChanged = (_: { key: string }) => {};

Object.assign(globalThis, {
  localStorage: { getItem: (name: string) => kept.get(name) ?? null, setItem: (name: string, value: string) => kept.set(name, value) },
  document: { documentElement: { dataset: {}, classList: { toggle: (name: string, on: boolean) => (on ? page.add(name) : page.delete(name)) } } },
  matchMedia: (query: string) => ({ get matches() { return query.includes(`scheme: ${computer}`); }, addEventListener() {} }),
  addEventListener: (_: string, heard: typeof choicesChanged) => (choicesChanged = heard),
});
const { changeLook } = await import('./look.ts');
const early = readFileSync(new URL('../../public/early.js', import.meta.url), 'utf8');

test('Zuno is light until you choose otherwise, before and after its code has loaded', () => {
  const cases: [chosen: string | null, computer: string, dark: boolean][] = [
    [null, 'light', false],
    [null, 'dark', false],
    ['light', 'dark', false],
    ['dark', 'light', true],
    ['auto', 'light', false],
    ['auto', 'dark', true],
  ];
  for (const [chosen, prefers, dark] of cases) {
    computer = prefers;
    kept.clear();
    if (chosen) kept.set('zuno.theme', chosen);

    page.clear();
    runInThisContext(early);
    assert.equal(page.has('dark'), dark, `early.js: chosen ${chosen}, computer ${prefers}`);

    page.clear();
    choicesChanged({ key: 'zuno.theme' });
    assert.equal(page.has('dark'), dark, `look.ts: chosen ${chosen}, computer ${prefers}`);
  }
});

test('choosing Automatic is remembered, so Zuno doesn’t go back to light', () => {
  changeLook({ mode: 'auto' });
  assert.equal(kept.get('zuno.theme'), 'auto');
});
