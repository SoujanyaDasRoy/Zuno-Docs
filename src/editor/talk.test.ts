import { Editor } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Comment } from '../library/types.ts';
import { schema } from './schema.ts';
import { answer, bringBack, remove, resolve, reword, wordsOf } from './talk.ts';

const said = (by: string, at: number, text: string) => ({ by, at, text });
const thread = (): Comment[] => [
  { id: 'a', ...said('asha', 1, 'Six weeks?'), replies: [said('meera', 2, 'Yes.'), said('asha', 3, 'Good.')] },
  { id: 'b', ...said('tomas', 4, 'A step here.'), replies: [] },
];

test('a comment or a reply can be changed, and says so', () => {
  const [first] = reword(thread(), 'a', 1, 'Eight weeks?');
  assert.deepEqual([first.text, first.changed, first.replies[1].changed], ['Eight weeks?', true, undefined]);
  const [again] = reword(thread(), 'a', 3, 'Great.');
  assert.deepEqual([again.changed, again.replies[1]], [undefined, { ...said('asha', 3, 'Great.'), changed: true }]);
});

test('deleting a comment leaves a note only where others answered', () => {
  const [first, second] = remove(thread(), 'a', 1);
  assert.deepEqual([first.text, first.gone, first.replies.length, second.id], ['', true, 2, 'b']);
  assert.deepEqual(remove(thread(), 'b', 4).map((c) => c.id), ['a']);
  assert.deepEqual(remove(thread(), 'a', 3)[0].replies.map((r) => r.text), ['Yes.']);
});

test('when the last answer to a deleted comment goes, all of it goes', () => {
  const left = remove(remove(remove(thread(), 'a', 1), 'a', 3), 'a', 2);
  assert.deepEqual(left.map((c) => c.id), ['b']);
});

test('undo brings back what was deleted, and keeps what was said since', () => {
  const [old, other] = thread();
  const later = answer(remove(thread(), 'a', 1), 'a', said('tomas', 9, 'What did it say?'));
  const [back] = bringBack(later, old, 1);
  assert.deepEqual([back.text, back.gone, back.replies.map((r) => r.at)], ['Six weeks?', undefined, [2, 3, 9]]);
  const [reply] = bringBack(answer(remove(thread(), 'a', 2), 'a', said('tomas', 9, 'Hm.')), old, 2);
  assert.deepEqual(reply.replies.map((r) => r.at), [2, 3, 9]);
  assert.deepEqual(bringBack(remove(thread(), 'b', 4), other, 4), thread());
});

test('resolving remembers who did it, and can be taken back', () => {
  const done = resolve(thread(), 'a', 'asha');
  assert.deepEqual([done[0].resolved, done[1].resolved], ['asha', undefined]);
  assert.deepEqual(resolve(done, 'a'), thread());
});

test('a comment knows its words, until they are deleted', () => {
  const about = (id: string) => ({ type: 'comment', attrs: { id } });
  const text = (words: string, ...marks: { type: string }[]) => ({ type: 'text', text: words, marks });
  const content = [
    { type: 'paragraph', content: [text('Three '), text('nights a', about('x')), text(' week', { type: 'bold' }, about('x')), text('.')] },
    { type: 'paragraph', content: [text('First', about('y'))] },
    { type: 'paragraph', content: [{ type: 'formula', attrs: { tex: 'x^2' }, marks: [about('y')] }] },
  ];
  const { state } = new Editor({ element: null, extensions: schema, content: { type: 'doc', content } });
  const words = wordsOf(state.doc);
  assert.deepEqual([words.get('x'), words.get('y'), words.get('z')], ['nights a week', 'First x^2', undefined]);
});
