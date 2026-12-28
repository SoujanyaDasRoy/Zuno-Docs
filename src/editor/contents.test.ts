import { Editor } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, h, p, quote } from '../library/build.ts';
import { headingsOf } from './contents.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';

const open = (body: ReturnType<typeof doc>) => new Editor({ element: null, extensions: schema, content: body });

test('the contents name every heading that says something', () => {
  const small = { ...h('Keys and lamps'), attrs: { level: 3 } };
  const { state } = open(doc({ type: 'contents' }, h('Opening up'), p('Side door first.'), small, h(''), quote(h('Said by someone else'))));
  const found = headingsOf(state);
  assert.deepEqual(
    found.map(({ text, deep, page }) => [text, deep, page]),
    [
      ['Opening up', false, undefined],
      ['Keys and lamps', true, undefined],
    ],
  );
  assert.equal(state.doc.nodeAt(found[1].pos)!.textContent, 'Keys and lamps');
});

test('a formula or a link to a document in a heading is part of what it says', () => {
  const rich = { ...h('What '), content: [{ type: 'text', text: 'What ' }, { type: 'formula', attrs: { tex: 'x^2' } }, { type: 'text', text: ' means' }] };
  assert.deepEqual(headingsOf(open(doc(rich)).state).map(({ text }) => text), ['What x^2 means']);
});

test('a table of contents has a sign of its own in Markdown', () => {
  const text = toMarkdown({ title: 'Handbook', body: doc(p('First.'), { type: 'contents' }, h('Opening up')) } as Parameters<typeof toMarkdown>[0]);
  assert.match(text, /^\[TOC\]$/m);
  assert.deepEqual(fromMarkdown(text).body.content!.map((piece) => piece.type), ['paragraph', 'contents', 'heading']);
  assert.deepEqual(fromMarkdown('About [TOC] in a sentence').body.content!.map((piece) => piece.type), ['paragraph']);
});
