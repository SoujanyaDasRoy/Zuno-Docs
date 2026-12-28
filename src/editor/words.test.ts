import { getSchema } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { EditorState, TextSelection, type Transaction } from '@tiptap/pm/state';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, h, p } from '../library/build.ts';
import type { Doc, Piece } from '../library/types.ts';
import { toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';
import { give, linesAt, lookAt, readSize, space } from './words.ts';

const words = getSchema(schema);
/** Opens these blocks with the letters from `from` to `to` selected. */
const select = (from: number, to: number, ...blocks: Piece[]) => {
  const state = EditorState.create({ doc: words.nodeFromJSON(doc(...blocks)) });
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, from, to)));
};
/** What a block looks like before anyone changes it: headings have their own font, are bold and larger. */
const own = (block: Node) =>
  block.type.name === 'heading' ? { font: 'show', weight: 'bold', points: 15 } : { font: 'geist', weight: 'normal', points: 11 };
/** Every run of words, with the marks on it. */
const runs = ({ doc: now }: Transaction) => {
  const found: [string, string][] = [];
  now.descendants((node) => void (node.isText && found.push([node.text!, node.marks.map((m) => m.attrs.value ?? m.type.name).join(' ')])));
  return found;
};

test('a size can be typed with a comma or a point, and stays between 6 and 48', () => {
  assert.deepEqual(['14', '12,5', '12.5', ' 9 pt', '11.3', '300', '2', '-20', 'big', ''].map(readSize), [14, 12.5, 12.5, 9, 11.5, 48, 6, 6, null, null]);
});

test('only the selected words get a font, a size or a colour', () => {
  const state = select(1, 6, p('Hello there'));
  assert.deepEqual(runs(give(state, 'font', 'serif', own)), [['Hello', 'serif'], [' there', '']]);
  assert.deepEqual(runs(give(state, 'points', 14, own)), [['Hello', '14'], [' there', '']]);
  assert.deepEqual(runs(give(state, 'ink', 'red', own)), [['Hello', 'red'], [' there', '']]);
});

test('words that get what their block has anyway keep nothing of their own', () => {
  const all = select(1, 13, h('Title'), p('Words'));
  const serif = all.apply(give(all, 'font', 'serif', own));
  assert.deepEqual(runs(give(serif, 'font', 'geist', own)), [['Title', 'geist'], ['Words', '']]);
  assert.deepEqual(runs(give(serif, 'font', 'show', own)), [['Title', ''], ['Words', 'show']]);
  const red = all.apply(give(all, 'ink', 'red', own));
  assert.deepEqual(runs(give(red, 'ink', null, own)), [['Title', ''], ['Words', '']]);
});

test('larger and smaller move each size by a step, so a heading stays larger than the text', () => {
  const all = select(1, 13, h('Title'), p('Words'));
  const larger = all.apply(give(all, 'points', (now) => now + 1, own));
  assert.deepEqual(runs(larger.tr), [['Title', '16'], ['Words', '12']]);
  assert.deepEqual(runs(give(larger, 'points', (now) => now - 1, own)), [['Title', ''], ['Words', '']]);
  const tiny = all.apply(give(all, 'points', 6, own));
  assert.deepEqual(runs(give(tiny, 'points', (now) => now - 1, own)), [['Title', '6'], ['Words', '6']]);
});

test('words are light or bold, never both', () => {
  const state = select(1, 6, p('Hello'));
  const light = state.apply(give(state, 'weight', 'light', own));
  const bold = light.apply(give(light, 'weight', 'bold', own));
  assert.deepEqual(runs(bold.tr), [['Hello', 'bold']]);
  assert.deepEqual(runs(light.tr.addMark(1, 6, words.marks.bold.create())), [['Hello', 'bold']], 'the B button');
  assert.deepEqual(runs(give(bold, 'weight', 'normal', own)), [['Hello', '']]);
});

test('the toolbar shows what the words have, or else what their block has', () => {
  const state = select(1, 6, p('Hello there'));
  assert.deepEqual(lookAt(state, own), { font: 'geist', weight: 'normal', points: 11, ink: null });
  const serif = state.apply(give(state, 'font', 'serif', own));
  const next = serif.apply(give(serif, 'weight', 'bold', own));
  assert.deepEqual(lookAt(next, own), { font: 'serif', weight: 'bold', points: 11, ink: null });
});

test('with no words selected, the next words you type get it', () => {
  const state = select(3, 3, p('Hello'));
  const next = state.apply(give(state, 'ink', 'blue', own));
  assert.equal(lookAt(next, own).ink, 'blue');
  assert.deepEqual(runs(next.tr.insertText('y')), [['He', ''], ['y', 'blue'], ['llo', '']]);
});

test('lines get closer or further apart in every paragraph and heading you select', () => {
  const state = select(3, 10, h('Title'), p('Words'), p('Not these'));
  const next = state.apply(space(state, 'wide'));
  assert.deepEqual(next.doc.content.content.map((b) => b.attrs.lines), ['wide', 'wide', null]);
  assert.deepEqual([linesAt(state), linesAt(next)], [null, 'wide']);
  assert.equal(linesAt(select(2, 2, { type: 'codeBlock', content: [{ type: 'text', text: 'code' }] })), undefined, 'code keeps its own');
  assert.deepEqual(next.apply(space(next, null)).doc.content.content.map((b) => b.attrs.lines), [null, null, null]);
});

test('Markdown keeps the words, not how they look', () => {
  const marks = [{ type: 'font', attrs: { value: 'serif' } }, { type: 'weight', attrs: { value: 'light' } }, { type: 'points', attrs: { value: 14 } }, { type: 'ink', attrs: { value: 'red' } }];
  const body = doc(p('One ', { type: 'text', text: 'red', marks }, ' word'));
  assert.equal(toMarkdown({ title: 'Colours', body } as Doc), '# Colours\n\nOne red word\n');
});
