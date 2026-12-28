import { Editor } from '@tiptap/core';
import type { Decoration } from '@tiptap/pm/view';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, doc, p, todo } from '../library/build.ts';
import { compare } from '../library/compare.ts';
import type { Piece } from '../library/types.ts';
import { Changes, signs } from './changes.ts';
import { schema } from './schema.ts';

const show = (before: Piece, after: Piece) => {
  const { body } = compare(before, after);
  return { body, editor: new Editor({ element: null, extensions: [...schema, Changes], content: body }) };
};
type Note = { way: string; n: number; say?: string };
/** Everything a comparison marked, from top to bottom. */
const notes = (piece: Piece): string[] => {
  const note = (piece.marks?.find((m) => m.type === 'change')?.attrs ?? piece.attrs?.change) as Note | undefined;
  return [...(note ? [`${note.n} ${note.way} ${note.say ?? piece.text ?? piece.type}`] : []), ...(piece.content ?? []).flatMap(notes)];
};
const at = (editor: Editor) =>
  signs(editor.state.doc)
    .find()
    .sort((a, b) => a.from - b.from)
    .map((d) => [editor.state.doc.textBetween(d.from, d.to), (d as Decoration & { type: { attrs: Record<string, string> } }).type.attrs] as const);

const pic: Piece = { type: 'figure', attrs: { src: 'picture:a' }, content: [{ type: 'text', text: 'Plan' }] };

test('the editor keeps every mark of a comparison', () => {
  const before = doc(p('Open until eleven.'), { type: 'codeBlock', content: [{ type: 'text', text: 'let a = 1' }] }, todo(['Call']), bullets('milk'), { type: 'horizontalRule' });
  const after = doc(p('Open until midnight, for now.'), { type: 'codeBlock', content: [{ type: 'text', text: 'let a = 2' }] }, pic, todo(['x Call']), bullets('milk', 'bread'), { type: 'file', attrs: { src: 'picture:b', name: 'b.pdf' } });
  const { body, editor } = show(before, after);
  assert.ok(notes(body).length > 8);
  assert.deepEqual(notes(editor.getJSON() as Piece), notes(body));
});

test('a sign stands before the first word of what came or went, once', () => {
  const bold: Piece = { type: 'text', text: 'three ', marks: [{ type: 'bold' }] };
  const { editor } = show(doc(p('Open two nights a week.')), doc(p('Open ', bold, 'long nights a week, for now.')));
  assert.deepEqual(at(editor).map(([text, { class: name }]) => [text, name]), [['two', 'sign-1'], ['three', 'sign-1'], [',', 'sign-1']]);
});

test('a thing without words says what happened to it', () => {
  const { editor } = show(doc(p('Same.'), pic, todo(['Call'])), doc(p('Same.'), todo(['x Call'])));
  assert.deepEqual(at(editor).map(([, attrs]) => attrs), [
    { class: 'came-out', 'data-n': '1', 'data-say': 'Picture removed' },
    { class: 'came-in', 'data-n': '2', 'data-say': 'Ticked' },
  ]);
});
