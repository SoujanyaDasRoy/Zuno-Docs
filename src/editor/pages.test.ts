import { Editor } from '@tiptap/core';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, p } from '../library/build.ts';
import { linesOf } from '../library/text.ts';
import type { Piece } from '../library/types.ts';
import { above, breakPage, key, lineAt, Pages, paginate, sheetOf, showPages, startsOf, startsPage, turnPage, type Block } from './pages.ts';
import { schema } from './schema.ts';

const ROOM = 900;
/** Blocks one under the other, with a little space between them. */
const stack = (...blocks: ({ height: number } & Partial<Block>)[]) => {
  let y = 0;
  return blocks.map(({ height, ...rest }, i): Block => {
    const top = i ? y + 18 : 0;
    y = top + height;
    return { top, bottom: y, ...rest };
  });
};
/** A paragraph of so many lines, each 20 high, which can go on on the next page. */
const words = (top: number, many: number): Block => ({
  top,
  bottom: top + many * 20,
  cut: (limit, from) => {
    const lines = Array.from({ length: many }, (_, i) => ({ top: top + i * 20, bottom: top + (i + 1) * 20 }));
    const at = lineAt(lines, limit, from);
    return at === undefined ? undefined : { y: lines[at].top, pos: at, kind: 'text' };
  },
});

test('pages hold every block, in order, and never leave a heading alone at the bottom', () => {
  const blocks = stack(...Array.from({ length: 200 }, (_, i) => ({ height: 20 + ((i * 37) % 300), stay: i % 9 === 0 })));
  const pages = paginate(blocks, ROOM);
  assert.ok(pages.length > 10);
  pages.forEach((page, i) => {
    assert.ok(page.used <= ROOM, `page ${i + 1} holds ${page.used}`);
    if (i) assert.ok(page.first > pages[i - 1].first);
    if (page.first) assert.ok(!blocks[page.first - 1].stay, 'a heading was left alone at the bottom of a page');
  });
});

test('a paragraph goes on on the next page, with at least two lines on either side', () => {
  // 45 lines fit. The 44th and 45th move when only one line would be left for the next page.
  const cuts = (top: number, many: number) => paginate([{ top: 0, bottom: top - 1 }, words(top, many)], ROOM).map((p) => p.cut?.pos);
  assert.deepEqual(cuts(500, 20), [undefined]);
  assert.deepEqual(cuts(500, 30), [undefined, 20]);
  assert.deepEqual(cuts(500, 21), [undefined, 19]);
  // One line would stay behind, so the whole paragraph moves.
  assert.deepEqual(cuts(870, 9), [undefined, undefined]);
  // Three lines can't be shared out two and two.
  assert.deepEqual(cuts(850, 3), [undefined, undefined]);
});

test('a very long paragraph runs over as many pages as it needs', () => {
  const pages = paginate([words(0, 100)], ROOM);
  assert.deepEqual(pages.map((p) => p.cut?.pos), [undefined, 45, 90]);
  assert.deepEqual(pages.map((p) => p.used), [900, 900, 200]);
});

test('a heading goes to the next page with the words under it', () => {
  const pages = paginate([{ top: 0, bottom: 800 }, { top: 820, bottom: 860, stay: true }, words(870, 10)], ROOM);
  assert.deepEqual(pages.map((p) => p.first), [0, 1]);
  assert.equal(pages[1].top, 820);
});

test('after a page break the next block starts a new page', () => {
  const blocks = stack({ height: 100 }, { height: 20, ends: true }, { height: 100 }, { height: 20, ends: true }, { height: 20, ends: true }, { height: 50 });
  assert.deepEqual(paginate(blocks, ROOM).map((p) => p.first), [0, 2, 4, 5]);
  // On a full page the sign itself hangs in the margin. It doesn't need a page.
  assert.deepEqual(paginate(stack({ height: 895 }, { height: 20, ends: true }, { height: 50 }), ROOM).map((p) => p.first), [0, 2]);
});

test('the space between two items of a list doesn’t count when a page ends there', () => {
  // The next item starts at 910, just past the end of the page. The one before it ends at 895, which fits.
  const list: Block = { top: 0, bottom: 1500, cut: () => ({ y: 910, end: 895, pos: 7, kind: 'block' }) };
  assert.deepEqual(paginate([list], ROOM).map((page) => [page.top, page.used]), [[0, 895], [910, 590]]);
});

test('a block that can’t be cut and is taller than a page makes its page longer', () => {
  const pages = paginate(stack({ height: 100 }, { height: 2000 }, { height: 100 }), ROOM);
  assert.deepEqual(pages.map((p) => [p.first, p.used]), [[0, 100], [1, 2000], [2, 100]]);
  assert.deepEqual(paginate(stack({ height: 2000 }), ROOM).length, 1);
});

test('the title can have page one to itself', () => {
  assert.deepEqual(paginate([{ top: 120, bottom: 1000 }], ROOM).map((p) => [p.first, p.top, p.used]), [[0, 0, 0], [0, 120, 880]]);
});

test('a table that goes on repeats its head, which takes room on each page', () => {
  const rows = 100;
  const table: Block = {
    top: 0,
    bottom: rows * 40,
    cut: (limit) => {
      const at = Math.floor(limit / 40);
      return { y: at * 40, pos: at, kind: 'row', again: 40 };
    },
  };
  const pages = paginate([table], ROOM);
  // 22 rows on the first page, then the head and 21 more on each of the others.
  assert.deepEqual(pages.map((p) => p.cut?.pos), [undefined, 22, 43, 64, 85]);
  assert.equal(pages[1].used, 40 + 21 * 40);
});

const write = (...content: Piece[]) => new Editor({ element: null, extensions: schema, content: { type: 'doc', content } });
const says = (editor: Editor) => (editor.getJSON() as Piece).content!.map((block) => (block.type === 'pageBreak' ? '---' : linesOf(block).join(' ')));

test('a page break goes where the cursor is, and you write on after it', () => {
  const at = (cursor: number, ...content: Piece[]) => {
    const editor = write(...content);
    editor.commands.setTextSelection(cursor);
    breakPage(editor);
    editor.state.doc.check();
    return [says(editor), editor.state.selection.$from.parent.textContent];
  };
  assert.deepEqual(at(6, p('One'), p('Two')), [['One', '---', 'Two'], 'Two']);
  assert.deepEqual(at(4, p('One'), p('Two')), [['One', '---', 'Two'], 'Two']);
  assert.deepEqual(at(7, p('One'), p('Two')), [['One', 'T', '---', 'wo'], 'wo']);
  assert.deepEqual(at(9, p('One'), p('Two')), [['One', 'Two', '---', ''], '']);
  assert.deepEqual(at(3, bullets('A', 'B'), p('Two')), [['A B', '---', 'Two'], 'Two']);
  // A caption belongs to its picture, so the page ends under both.
  const figure = { type: 'figure', attrs: { src: 'map.png' }, content: [{ type: 'text', text: 'Map' }] };
  for (const cursor of [1, 2, 4]) assert.deepEqual(at(cursor, figure, p('Two')), [['Map', '---', 'Two'], 'Two']);
});

test('a block can start on a new page, and stop doing so', () => {
  const editor = write(p('One'), p('Two'));
  turnPage(editor, 5);
  assert.deepEqual(says(editor), ['One', '---', 'Two']);
  assert.equal(startsPage(editor.state.doc, 6), true);
  turnPage(editor, 6);
  assert.deepEqual(says(editor), ['One', 'Two']);
  assert.equal(startsPage(editor.state.doc, 5), false);
});

/** A document that lies on paper. Its second page starts at the first of these places, its third at the next. */
const onPaper = (starts: number[], ...content: Piece[]) => {
  const editor = new Editor({ element: null, extensions: [...schema, Pages], content: { type: 'doc', content } });
  for (const plugin of editor.extensionManager.plugins) if (plugin.spec.key === key) editor.registerPlugin(plugin);
  const marks = starts.map((pos, i) => Decoration.widget(pos, () => null as never, { page: i + 1 }));
  editor.view.dispatch(editor.state.tr.setMeta(key, { sheet: sheetOf(), marks: DecorationSet.create(editor.state.doc, marks) }));
  return editor;
};

test('close up, every page keeps the words it had on paper, whatever you write', () => {
  const editor = onPaper([5, 14], p('One'), p('Two'), p('Three goes on'));
  assert.deepEqual(startsOf(editor.state), [5, 14]);
  showPages(editor, 'near');
  assert.deepEqual(startsOf(editor.state), [5, 14]);
  editor.commands.insertContentAt(1, { type: 'text', text: 'Zero ' });
  assert.deepEqual(startsOf(editor.state), [10, 19]);
  // The words on both sides of where a page ends. One paragraph is left, and the page ends in the middle of it.
  editor.commands.deleteRange({ from: 13, to: 21 });
  assert.deepEqual([says(editor), startsOf(editor.state)], [['Zero One', 'Tw goes on'], [10, 13]]);
});

test('close up, a page without words is gone', () => {
  const editor = onPaper([5, 10], p('One'), p('Two'), p('Six'));
  showPages(editor, 'near');
  editor.commands.deleteRange({ from: 10, to: 15 });
  assert.deepEqual([says(editor), startsOf(editor.state)], [['One', 'Two'], [5]]);
  editor.commands.deleteRange({ from: 0, to: 10 });
  assert.deepEqual([says(editor), startsOf(editor.state)], [[''], []]);
});

test('close up, a page break starts a new page at once, until you take it away', () => {
  const editor = onPaper([5], p('One'), p('Two'), p('Six'));
  showPages(editor, 'near');
  turnPage(editor, 10);
  assert.deepEqual(startsOf(editor.state), [5, 11]);
  turnPage(editor, 11);
  assert.deepEqual(startsOf(editor.state), [5]);
});

test('close up, a document that never lay on paper is one page, and Canvas has none', () => {
  const editor = onPaper([], p('One'));
  showPages(editor, null);
  assert.equal(startsOf(editor.state), undefined);
  showPages(editor, 'near');
  assert.deepEqual(startsOf(editor.state), []);
  showPages(editor, null);
  assert.equal(startsOf(editor.state), undefined);
});

test('a sheet of paper never ends in the middle of a line', () => {
  const lines = (from: number, high: number) => Array.from({ length: 80 }, (_, i) => ({ top: from + i * high, bottom: from + (i + 1) * high - 4 }));
  assert.equal(above(lines(0, 20), 890, 0), 880);
  assert.equal(above(lines(0, 20), 898, 0), 898, 'between two lines');
  // Two columns whose lines don't stand beside each other: 800 is the first place that is free in both.
  assert.equal(above([...lines(0, 20), ...lines(10, 24)], 890, 0), 800);
  // A picture can't be helped.
  assert.equal(above([{ top: 0, bottom: 2000 }], 890, 0), 890);
});
