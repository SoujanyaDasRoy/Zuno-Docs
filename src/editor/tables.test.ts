import { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { TableMap } from '@tiptap/pm/tables';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { p, table } from '../library/build.ts';
import type { Piece } from '../library/types.ts';
import { toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';
import { between, copyColumns, copyRows, dropColumns, dropRows, pullEdge, setShares, sharesOf } from './tables.ts';

const write = (...content: Piece[]) => new Editor({ element: null, extensions: schema, content: { type: 'doc', content } });
const tableIn = (editor: Editor) => editor.state.doc.firstChild!;
/** Selects the cells from one to another. Rows and columns count from 0. */
const pick = (editor: Editor, [row, column]: number[], [toRow, toColumn] = [row, column]) => {
  const { map, width } = TableMap.get(tableIn(editor));
  editor.commands.setCellSelection({ anchorCell: 1 + map[row * width + column], headCell: 1 + map[toRow * width + toColumn] });
};
/** What each row says. A joined cell also says how many columns and rows it takes. */
const grid = (editor: Editor) => {
  const rows: string[] = [];
  tableIn(editor).forEach((row) => {
    const cells: string[] = [];
    row.forEach(({ textContent, attrs: { colspan, rowspan } }) => void cells.push(colspan * rowspan > 1 ? `${textContent} ${colspan}x${rowspan}` : textContent));
    rows.push(cells.join(' | '));
  });
  return rows;
};
const nights = () => table(['Night', 'Hours', 'Desk'], ['Tuesday', '6 to 12', 'Meera'], ['Thursday', '', 'Tomas'], ['Saturday', '', 'Leo']);
const rounded = (shares: number[] | null) => shares?.map((share) => Math.round(share));

test('columns share the width of the table, whatever numbers they came with', () => {
  const shares = (...widths: (number | null)[]) => {
    const one = table(widths.map(String));
    one.content![0].content!.forEach((cell, i) => (cell.attrs = { colwidth: widths[i] === null ? null : [widths[i]] }));
    return rounded(sharesOf(tableIn(write(one))));
  };
  assert.equal(shares(null, null), undefined, 'as wide as the words in them need');
  assert.deepEqual(shares(200, 100, 100), [50, 25, 25]);
  // A new column has no number yet. It gets as much as the others have on average.
  assert.deepEqual(shares(200, 100, null), [44, 22, 33]);
});

test('edges on the screen give the shares, also when one of them can’t be seen', () => {
  assert.deepEqual(between([0, 20, 50, 100]), [20, 30, 50]);
  // The columns under one wide cell that is joined in every row.
  assert.deepEqual(between([0, undefined, undefined, 60, 100]), [20, 20, 20, 40]);
});

test('an edge moves between two columns, and never makes one too thin', () => {
  assert.deepEqual(pullEdge([40, 20, 40], 0, -10, 15), [30, 30, 40]);
  assert.deepEqual(pullEdge([40, 20, 40], 0, 10, 15), [45, 15, 40]);
  assert.deepEqual(pullEdge([40, 20, 40], 1, -30, 15), [40, 15, 45]);
  // It was too thin already. It can only get wider.
  assert.deepEqual(pullEdge([50, 10, 40], 1, -5, 15), [50, 10, 40]);
  assert.deepEqual(pullEdge([50, 10, 40], 1, 10, 15), [50, 20, 30]);
});

test('widths stay right when cells are joined and columns come and go', () => {
  const editor = write(nights());
  const now = () => rounded(sharesOf(tableIn(editor)));
  editor.view.dispatch(setShares(editor.state.tr, 0, [50, 30, 20]));
  assert.deepEqual(now(), [50, 30, 20]);
  pick(editor, [0, 1], [0, 2]);
  editor.commands.mergeCells();
  assert.deepEqual([grid(editor)[0], now()], ['Night | HoursDesk 2x1', [50, 30, 20]]);
  editor.view.dispatch(setShares(editor.state.tr, 0, [20, 40, 40]));
  assert.deepEqual(now(), [20, 40, 40], 'also through a joined cell');
  pick(editor, [1, 0]);
  editor.commands.deleteColumn();
  assert.deepEqual(now(), [50, 50]);
  editor.state.doc.check();
});

test('joined cells keep the others in their own columns in Markdown', () => {
  const editor = write(nights());
  pick(editor, [1, 1], [3, 1]);
  editor.commands.mergeCells();
  assert.deepEqual(grid(editor), ['Night | Hours | Desk', 'Tuesday | 6 to 12 1x3 | Meera', 'Thursday | Tomas', 'Saturday | Leo']);
  const said = toMarkdown({ title: 'Rota', body: editor.getJSON() as Piece } as Parameters<typeof toMarkdown>[0]);
  const rows = said.split('\n').filter((line) => line.startsWith('|'));
  assert.deepEqual(rows.map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()).join(',')).filter((line) => !line.includes('---')), [
    'Night,Hours,Desk',
    'Tuesday,6 to 12,Meera',
    'Thursday,,Tomas',
    'Saturday,,Leo',
  ]);
});

const kindsOf = (node: Node) => {
  const kinds: string[] = [];
  node.forEach((row) => void kinds.push(row.firstChild!.type.name));
  return kinds;
};

test('a row is copied with everything in it', () => {
  const editor = write(nights());
  pick(editor, [1, 0], [2, 0]);
  editor.commands.setCellAttribute('hue', 'yellow');
  copyRows(editor);
  assert.deepEqual(grid(editor), ['Night | Hours | Desk', 'Tuesday | 6 to 12 | Meera', 'Thursday |  | Tomas', 'Tuesday | 6 to 12 | Meera', 'Thursday |  | Tomas', 'Saturday |  | Leo']);
  assert.equal(tableIn(editor).child(3).firstChild!.attrs.hue, 'yellow');
  editor.state.doc.check();
  // A table has one head. Its copy is an ordinary row.
  pick(editor, [0, 1]);
  copyRows(editor);
  assert.deepEqual(kindsOf(tableIn(editor)).slice(0, 3), ['tableHeader', 'tableCell', 'tableCell']);
  assert.equal(grid(editor)[1], 'Night | Hours | Desk');
});

test('a joined cell is copied whole, with every row or column it takes', () => {
  const editor = write(nights());
  pick(editor, [1, 1], [2, 1]);
  editor.commands.mergeCells();
  pick(editor, [2, 0]);
  copyRows(editor);
  assert.deepEqual(grid(editor), [
    'Night | Hours | Desk',
    'Tuesday | 6 to 12 1x2 | Meera',
    'Thursday | Tomas',
    'Tuesday | 6 to 12 1x2 | Meera',
    'Thursday | Tomas',
    'Saturday |  | Leo',
  ]);
  const wide = write(nights());
  pick(wide, [1, 1], [1, 2]);
  wide.commands.mergeCells();
  pick(wide, [0, 1]);
  copyColumns(wide);
  assert.deepEqual(grid(wide), ['Night | Hours | Desk | Hours | Desk', 'Tuesday | 6 to 12Meera 2x1 | 6 to 12Meera 2x1', 'Thursday |  | Tomas |  | Tomas', 'Saturday |  | Leo |  | Leo']);
  for (const { state } of [editor, wide]) {
    state.doc.check();
    assert.equal(TableMap.get(state.doc.firstChild!).problems, null);
  }
});

test('rows and columns can be removed, and with the last one the table goes', () => {
  const editor = write(nights(), p('After'));
  pick(editor, [1, 0], [2, 0]);
  dropRows(editor);
  assert.deepEqual(grid(editor), ['Night | Hours | Desk', 'Saturday |  | Leo']);
  pick(editor, [0, 1]);
  dropColumns(editor);
  assert.deepEqual(grid(editor), ['Night | Desk', 'Saturday | Leo']);
  pick(editor, [0, 0], [1, 1]);
  dropRows(editor);
  assert.deepEqual(editor.state.doc.childCount, 1);
  assert.equal(editor.state.doc.textContent, 'After');
});
