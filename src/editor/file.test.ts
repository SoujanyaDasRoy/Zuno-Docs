import { Editor, getSchema } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, h, p } from '../library/build.ts';
import type { Piece } from '../library/types.ts';
import { select } from './file.ts';
import { after } from './lines.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';

const card = (id: string, name: string): Piece => ({ type: 'file', attrs: { src: `picture:${id}`, name } });
const words = getSchema(schema);
const written = (...content: Piece[]) => toMarkdown({ title: 'Meeting', body: doc(...content) } as Parameters<typeof toMarkdown>[0]);
/** What a text becomes, in one line: "paragraph(See ) file:a.pdf" */
const read = (text: string) => {
  const { title, body } = fromMarkdown(text);
  words.nodeFromJSON(body).check();
  const say = (piece: Piece): string =>
    piece.type === 'file' ? `file:${piece.attrs!.name}` : (piece.text ?? `${piece.type}(${(piece.content ?? []).map(say).join(' ')})`);
  return { title, all: body.content!.map(say).join(' ') };
};

test('a file in a document is a link in Markdown, and comes back as a card', () => {
  const text = written(p('See this.'), card('b', 'Heating quote.pdf'));
  assert.match(text, /^\[Heating quote\.pdf\]\(picture:b\)$/m);
  const { type, attrs } = fromMarkdown(text).body.content![1];
  assert.deepEqual([type, attrs!.src, attrs!.name], ['file', 'picture:b', 'Heating quote.pdf']);
});

test('its name stays the same, whatever signs are in it', () => {
  for (const name of ['Q[1] \\ [draft.pdf', '*a* _b_ __c__.txt', '$5 and $6.csv', '`x` "y" <i>.zip', 'R&D 50%.pdf', 'نوٹس.pdf', '1. first.md'])
    assert.equal(read(written(card('b', name), p('After'))).all, `file:${name} paragraph(After)`);
});

test('a file is a block of its own, so a sentence is split around it', () => {
  assert.equal(read('See [a.pdf](picture:a) there').all, 'paragraph(See ) file:a.pdf paragraph( there)');
  assert.equal(read('# Meeting\n\n- [a.pdf](picture:a)\n- b').all, 'bulletList(listItem(paragraph() file:a.pdf) listItem(paragraph(b)))');
  assert.equal(read('| a |\n| --- |\n| [a.pdf](picture:a) |').all, 'table(tableRow(tableHeader(paragraph(a))) tableRow(tableCell(file:a.pdf)))');
  assert.deepEqual(read('# [a.pdf](picture:a) Meeting\n\nWords'), { title: 'Meeting', all: 'file:a.pdf paragraph(Words)' });
});

test('a table keeps the files in its cells', () => {
  const cell = (...content: Piece[]): Piece => ({ type: 'tableCell', content });
  const table = { type: 'table', content: [{ type: 'tableRow', content: [cell(p('One'), card('a', 'a.pdf')), cell(p('Two'))] }] };
  assert.match(written(table), /\[a\.pdf\]\(picture:a\)/);
});

test('turning lines into headings leaves the files among them alone', () => {
  const editor = new Editor({ element: null, extensions: schema, content: doc(p('One'), card('a', 'a.pdf'), p('Two')) });
  editor.chain().selectAll().setHeading({ level: 2 }).run();
  assert.deepEqual(editor.getJSON().content!.map((piece) => piece.type), ['heading', 'file', 'heading']);
});

test('Backspace under a file and Delete above it select the file first', () => {
  const press = (at: number, way: -1 | 1) => {
    const editor = new Editor({ element: null, extensions: schema, content: doc(p('One'), card('a', 'a.pdf'), p('Two'), p()) });
    const done = editor.chain().setTextSelection(at).command(select(way)).run();
    return done && editor.state.selection.toJSON();
  };
  const chosen = { type: 'node', anchor: 5 };
  assert.deepEqual([press(7, -1), press(4, 1)], [chosen, chosen]);
  // In the middle of a word, and at the end that has no file, the keys do what they always do.
  assert.deepEqual([press(8, -1), press(3, 1), press(7, 1), press(4, -1), press(12, -1)], [false, false, false, false, false]);
});

test('something new goes under a file that is selected, never in its place', () => {
  const editor = new Editor({ element: null, extensions: schema, content: doc(h('Files'), card('a', 'a.pdf')) });
  editor.chain().setNodeSelection(7).command(after).insertContent(card('b', 'b.pdf')).run();
  assert.deepEqual(editor.getJSON().content!.map((piece) => piece.attrs?.name), [undefined, 'a.pdf', 'b.pdf']);
});
