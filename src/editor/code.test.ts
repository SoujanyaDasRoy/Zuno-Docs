import { common, createLowlight } from 'lowlight';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLangs, langs, nameOfLang, piecesOf } from './code.ts';

const low = createLowlight(common);

test('a language is found by its name or a short form of it', () => {
  assert.equal(nameOfLang(null), 'Plain text');
  assert.equal(nameOfLang('js'), 'JavaScript');
  assert.equal(nameOfLang('python'), 'Python');
  assert.equal(nameOfLang('mermaid'), 'mermaid', 'one Zuno doesn’t know keeps its own name');
  assert.deepEqual(findLangs('script').map((l) => l.name), ['JavaScript', 'TypeScript']);
  assert.deepEqual(findLangs(' C+').map((l) => l.name), ['C++']);
  assert.equal(findLangs('')[0].name, 'Plain text');
});

test('every language on the list can be coloured', () => {
  for (const { id, short } of langs.slice(1)) for (const name of [id, ...short]) assert.ok(low.registered(name), name);
});

test('each piece of code knows what it is', () => {
  const text = 'for x in y: # hi';
  const pieces = piecesOf(low.highlight('python', text)).map(({ from, to, kind }) => [text.slice(from, to), kind]);
  assert.deepEqual(pieces, [['for', 'hljs-keyword'], ['in', 'hljs-keyword'], ['# hi', 'hljs-comment']]);
  // Something inside something else counts as what it is itself.
  const js = '`a${1}`';
  assert.deepEqual(
    piecesOf(low.highlight('javascript', js)).map(({ from, to, kind }) => [js.slice(from, to), kind]),
    [['`a', 'hljs-string'], ['${', 'hljs-subst'], ['1', 'hljs-number'], ['}', 'hljs-subst'], ['`', 'hljs-string']],
  );
});
