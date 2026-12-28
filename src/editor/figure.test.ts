import { Editor, type ChainedCommands } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { AllSelection, TextSelection } from '@tiptap/pm/state';
import { CellSelection } from '@tiptap/pm/tables';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, p } from '../library/build.ts';
import type { Piece } from '../library/types.ts';
import { moveCrop, pullCrop, pullWide, readCrop, shapeCrop, tidyCrop, WHOLE, type Crop } from './figure.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';

const round = (crop: Crop) => crop.map((n) => Math.round(n * 10) / 10);

test('a shape takes as much of the picture as it can, around the part you had', () => {
  // A square in a picture twice as wide as it is high.
  assert.deepEqual(round(shapeCrop(WHOLE, 1, 2)), [25, 0, 50, 100]);
  assert.deepEqual(round(shapeCrop([80, 0, 20, 100], 1, 2)), [50, 0, 50, 100]);
  // A wide shape in a tall picture.
  assert.deepEqual(round(shapeCrop([0, 0, 100, 20], 16 / 9, 0.5)), [0, 0, 100, 28.1]);
});

test('the part that stays never leaves the picture', () => {
  assert.deepEqual(moveCrop([10, 10, 50, 50], 5, -4), [15, 6, 50, 50]);
  assert.deepEqual(moveCrop([10, 10, 50, 50], 90, -90), [50, 0, 50, 50]);
});

test('a corner moves and the one across from it stays', () => {
  assert.deepEqual(pullCrop([10, 10, 50, 50], [1, 1], 10, 20), [10, 10, 60, 70]);
  assert.deepEqual(pullCrop([10, 10, 50, 50], [-1, -1], 10, 20), [20, 30, 40, 30]);
  assert.deepEqual(pullCrop([10, 10, 50, 50], [1, -1], 90, -90), [10, 0, 90, 60]);
  // It can't be pulled past the other corner.
  assert.deepEqual(pullCrop([10, 10, 50, 50], [1, 1], -90, -90), [10, 10, 5, 5]);
});

test('with a shape, the corners keep it', () => {
  // Twice as many hundredths wide as high.
  assert.deepEqual(pullCrop([0, 0, 40, 20], [1, 1], 20, 0, 2), [0, 0, 60, 30]);
  assert.deepEqual(pullCrop([0, 0, 40, 20], [1, 1], 0, 90, 2), [0, 0, 100, 50]);
  assert.deepEqual(pullCrop([60, 80, 40, 20], [-1, -1], -90, -90, 2), [0, 50, 100, 50]);
  assert.deepEqual(pullCrop([0, 0, 40, 20], [1, 1], -90, -90, 2), [0, 0, 10, 5]);
});

test('the whole picture is no crop at all', () => {
  assert.equal(tidyCrop([0.01, 0, 99.98, 100]), null);
  assert.deepEqual(tidyCrop([10.123456, 0, 50, 99.999]), [10.12, 0, 50, 100]);
});

test('a crop that makes no sense is left out', () => {
  assert.deepEqual(readCrop('10,0,50,100'), [10, 0, 50, 100]);
  for (const said of ['', '10,0,50', '60,0,50,100', '-1,0,50,50', 'a,b,c,d', '0,0,0,0']) assert.equal(readCrop(said), null, said);
});

test('pulling a corner changes how wide a picture is', () => {
  // A picture at the side grows as far as the mouse goes. One in the middle grows on both sides.
  assert.equal(pullWide(40, 60, 600, 1, false), 50);
  assert.equal(pullWide(40, 60, 600, 1, true), 60);
  assert.equal(pullWide(40, 60, 600, -1, false), 30);
  // It catches the four sizes on the bar, and stops at both ends.
  assert.equal(pullWide(40, 71, 600, 1, false), 52);
  assert.equal(pullWide(90, 400, 600, 1, false), 100);
  assert.equal(pullWide(20, -400, 600, 1, false), 10);
});

const picture = (attrs: object) => ({
  type: 'figure',
  attrs: { src: 'picture:1', alt: 'A lamp', ...attrs },
  content: [{ type: 'text', text: 'After dark' }],
});

test('a picture from before sizes existed still opens, and one with a size keeps it', () => {
  const open = (attrs: object) => {
    const editor = new Editor({ element: null, extensions: schema, enableContentCheck: true, content: doc(picture(attrs)) });
    return { ...editor.getJSON().content![0].attrs };
  };
  assert.deepEqual(open({}), { src: 'picture:1', alt: 'A lamp', wide: null, side: null, crop: null });
  const cut = { wide: 52, side: 'right', crop: [10, 0, 50, 100] };
  assert.deepEqual(open(cut), { src: 'picture:1', alt: 'A lamp', ...cut });
});

test('Markdown keeps the picture and its words, whatever its size', () => {
  const text = toMarkdown({ title: 'Lamps', body: doc(picture({ wide: 52, side: 'left' })) } as Parameters<typeof toMarkdown>[0]);
  assert.match(text, /!\[A lamp\]\(picture:1 "After dark"\)/);
  assert.deepEqual(fromMarkdown(text).body.content!.map((piece) => piece.type), ['figure']);
});

const turning: Record<string, (chain: ChainedCommands) => ChainedCommands> = {
  text: (c) => c.setParagraph(),
  heading: (c) => c.setHeading({ level: 2 }),
  code: (c) => c.setCodeBlock(),
  bullets: (c) => c.toggleBulletList(),
  checklist: (c) => c.toggleTaskList(),
  plain: (c) => c.clearNodes(),
  delete: (c) => c.deleteCurrentNode(),
};

/** Every picture in the document, with its width and its caption. */
function figuresIn(document: Node) {
  const found: unknown[] = [];
  document.descendants((node) => void (node.type.name === 'figure' && found.push([node.attrs.src, node.attrs.wide, node.textContent])));
  return found;
}

test('whatever lines are turned into, a picture among them stays the picture it was', () => {
  for (const [name, turn] of Object.entries(turning))
    for (const words of ['After dark', '']) {
      const figure = { ...picture({ wide: 52 }), content: words ? [{ type: 'text', text: words }] : [] };
      /** The picture afterwards, and the kinds of blocks there are. */
      const turned = (from: number, to: number) => {
        const editor = new Editor({ element: null, extensions: schema, content: doc(p('Above'), figure, p('Below')) });
        const { doc: before, tr } = editor.state;
        editor.view.dispatch(tr.setSelection(to < 0 ? new AllSelection(before) : TextSelection.create(before, from, to)));
        turn(editor.chain()).run();
        editor.state.doc.check();
        assert.deepEqual(figuresIn(editor.state.doc), [['picture:1', 52, words]], `${name}, from ${from} to ${to}, with “${words}” under it`);
        return editor.getJSON().content!.map((block) => block.type);
      };
      const same = ['paragraph', 'figure', 'paragraph'];
      assert.deepEqual(turned(8, 8), same, `${name} in a caption changes nothing`);
      const kinds = [turned(2, 11 + words.length), turned(0, -1)];
      if (name === 'heading') assert.deepEqual(kinds, [['heading', 'figure', 'heading'], ['heading', 'figure', 'heading']]);
    }
});

test('pictures in selected table cells stay pictures too', () => {
  const figure = { ...picture({ wide: 52 }), content: [{ type: 'text', text: 'Map' }] };
  const row = [[p('One'), figure], [figure, p('Two')]].map((content: Piece[]) => ({ type: 'tableCell', content }));
  for (const [name, turn] of Object.entries(turning))
    for (const [one, other] of [[2, 14], [14, 2]]) {
      const editor = new Editor({ element: null, extensions: schema, content: doc({ type: 'table', content: [{ type: 'tableRow', content: row }] }) });
      const { doc: before, tr } = editor.state;
      editor.view.dispatch(tr.setSelection(CellSelection.create(before, one, other)));
      turn(editor.chain()).run();
      editor.state.doc.check();
      assert.deepEqual(figuresIn(editor.state.doc), Array(2).fill(['picture:1', 52, 'Map']), `${name}, from the cell at ${one}`);
    }
});

test('the same words stay selected when a picture gets an empty line above it', () => {
  // Made into plain lines, One and Two leave the list. The pictures stay in it, and there the first block is always a line of text.
  const figure = { ...picture({}), content: [{ type: 'text', text: 'Map' }] };
  const editor = new Editor({ element: null, extensions: schema, content: doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('One'), p('Two'), figure, figure] }] }) });
  const words = () => {
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to, ' ');
  };
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 5, 15)));
  assert.equal(words(), 'e Two Ma');
  editor.commands.clearNodes();
  assert.equal(words().replace(/ +/g, ' '), 'e Two Ma');
});
