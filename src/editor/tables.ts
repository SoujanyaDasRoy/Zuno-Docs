import { Extension, type Editor, type Extensions, type JSONContent } from '@tiptap/core';
import { renderTableToMarkdown, Table, TableCell, TableHeader, TableRow, TableView } from '@tiptap/extension-table';
import { Fragment, type Node } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { selectedRect, TableMap } from '@tiptap/pm/tables';

/** Tables: columns that share the width of the text, coloured and joined cells, and copying or removing whole rows and columns. */

/** The colours of a cell. ui.css has a shade of each for both themes. */
export const HUES = { blue: 'Blue', orange: 'Orange', violet: 'Violet', pink: 'Pink', yellow: 'Yellow', green: 'Green' };

// ---------- widths ----------

/**
 * The document keeps a width for each column the way other editors do, as a number. Here those numbers only say how the columns share the table.
 * Together they make this, so a table you copy to another app is about as wide as a page.
 */
const WHOLE = 640;

/** Each column's share of the table in percent, or null while the columns are as wide as their words need. */
export function sharesOf(table: Node) {
  const { map, width: columns } = TableMap.get(table);
  const widths = Array<number>(columns).fill(0);
  // Cells that were joined may have lost the width of a column. Then another row still has it.
  table.forEach((row, at, r) => {
    let column = 0;
    row.forEach((cell, offset) => {
      while (map[r * columns + column] !== at + 1 + offset) column++;
      cell.attrs.colwidth?.forEach((width: number, i: number) => (widths[column + i] ||= width));
    });
  });
  const known = widths.filter(Boolean);
  if (!known.length) return null;
  const usual = known.reduce((sum, width) => sum + width) / known.length;
  return widths.map((width) => (100 * (width || usual)) / (usual * widths.length));
}

export function setShares(tr: Transaction, pos: number, shares: number[]) {
  const table = tr.doc.nodeAt(pos)!;
  const map = TableMap.get(table);
  for (const cell of new Set(map.map)) {
    const left = map.colCount(cell);
    const own = shares.slice(left, left + table.nodeAt(cell)!.attrs.colspan);
    tr.setNodeAttribute(pos + 1 + cell, 'colwidth', own.map((share) => Math.max(1, Math.round((share / 100) * WHOLE))));
  }
  return tr;
}

/** The shares of columns whose edges stand at these places, in percent. An edge that no row shows goes halfway between its neighbours. */
export function between(places: (number | undefined)[]) {
  const known = [...places];
  known.forEach((place, i) => {
    if (place !== undefined) return;
    const next = known.findIndex((p, j) => j > i && p !== undefined);
    known[i] = known[i - 1]! + (known[next]! - known[i - 1]!) / (next - i + 1);
  });
  return known.slice(1).map((place, i) => place! - known[i]!);
}

/** Moves the edge after a column by so many percent. Neither neighbour gets thinner than `least`, unless it was already. */
export function pullEdge(shares: number[], edge: number, by: number, least: number) {
  const [a, b] = [shares[edge], shares[edge + 1]];
  const move = Math.max(Math.min(0, least - a), Math.min(Math.max(0, b - least), by));
  return shares.map((share, i) => (i === edge ? a + move : i === edge + 1 ? b - move : share));
}

/** Draws a table. The library makes columns so many pixels wide; this makes them shares of the text's width, on any screen and paper. */
class Shares extends TableView {
  constructor(...all: ConstructorParameters<typeof TableView>) {
    super(...all);
    this.fit();
  }
  update(node: Node) {
    const same = super.update(node);
    if (same) this.fit();
    return same;
  }
  fit() {
    const shares = sharesOf(this.node);
    this.table.classList.toggle('shared', !!shares);
    this.table.style.width = this.table.style.minWidth = '';
    this.table.style.setProperty('--columns', String(this.colgroup.children.length));
    [...this.colgroup.children].forEach((col, i) => ((col as HTMLElement).style.cssText = shares ? `width: ${shares[i]}%` : ''));
  }
}

// ---------- rows and columns ----------

/** Is its first row a head? Then that is said again on every page the table runs on to. */
export function headed(table: Node) {
  let head = true;
  table.firstChild!.forEach((cell) => (head &&= cell.type.name === 'tableHeader'));
  return head;
}

/** Some rows (or columns), and as many more as it takes to have only whole cells, so none sticks out. */
function whole(map: TableMap, from: number, to: number, way: 'rows' | 'columns') {
  const spans = [...new Set(map.map)].map((cell) => {
    const { top, bottom, left, right } = map.findCell(cell);
    return way === 'rows' ? [top, bottom] : [left, right];
  });
  for (let grew = true; grew; ) {
    grew = false;
    for (const [start, end] of spans) {
      if (start >= to || end <= from || (start >= from && end <= to)) continue;
      from = Math.min(from, start);
      to = Math.max(to, end);
      grew = true;
    }
  }
  return [from, to];
}

export function copyRows({ state, view }: Editor) {
  const { map, table, tableStart, top, bottom } = selectedRect(state);
  const [from, to] = whole(map, top, bottom, 'rows');
  let at = tableStart;
  const copies: Node[] = [];
  table.forEach((row, _, i) => {
    if (i < to) at += row.nodeSize;
    if (i < from || i >= to) return;
    const cells: Node[] = [];
    // A table has one head. Its copy is a row like any other.
    row.forEach((cell) => void cells.push(!i && headed(table) ? state.schema.nodes.tableCell.create(cell.attrs, cell.content) : cell));
    copies.push(row.copy(Fragment.from(cells)));
  });
  view.dispatch(state.tr.insert(at, copies));
}

export function copyColumns({ state, view }: Editor) {
  const { map, table, tableStart, left, right } = selectedRect(state);
  const [from, to] = whole(map, left, right, 'columns');
  const { tr } = state;
  // From the last row up, so the places above stay where they are.
  for (let row = map.height - 1; row >= 0; row--) {
    const cells = [...new Set(map.map.slice(row * map.width + from, row * map.width + to))]
      .filter((cell) => map.findCell(cell).top === row)
      .map((cell) => table.nodeAt(cell)!);
    tr.insert(tableStart + map.positionAt(row, to, table), cells);
  }
  view.dispatch(tr);
}

/** Without any row or column left there is no table. */
export const dropRows = ({ commands }: Editor) => commands.deleteRow() || commands.deleteTable();
export const dropColumns = ({ commands }: Editor) => commands.deleteColumn() || commands.deleteTable();

// ---------- the nodes ----------

/** Markdown has no sign for joined cells. The places they take are written as empty cells, so the others stay in their own columns. */
function apart(table: JSONContent): JSONContent {
  const taken: boolean[][] = table.content!.map(() => []);
  return {
    ...table,
    content: table.content!.map((row, r) => {
      const cells: JSONContent[] = [];
      const skip = () => {
        while (taken[r][cells.length]) cells.push({ type: 'tableCell' });
      };
      for (const cell of row.content ?? []) {
        skip();
        const { colspan = 1, rowspan = 1 } = cell.attrs ?? {};
        for (let y = r; y < Math.min(r + rowspan, taken.length); y++) for (let x = 0; x < colspan; x++) taken[y][cells.length + x] = true;
        cells.push(cell);
      }
      skip();
      return { ...row, content: cells };
    }),
  };
}

const Hue = Extension.create({
  name: 'hue',
  addGlobalAttributes: () => [
    {
      types: ['tableCell', 'tableHeader'],
      attributes: {
        hue: {
          default: null,
          parseHTML: (el) => (el.dataset.hue! in HUES ? el.dataset.hue : null),
          renderHTML: ({ hue }) => (hue in HUES ? { class: `c-${hue}`, 'data-hue': hue } : {}),
        },
      },
    },
  ],
});

export const tables: Extensions = [
  Table.extend({ renderMarkdown: (node, h) => renderTableToMarkdown(apart(node), h) }).configure({ allowTableNodeSelection: true, View: Shares }),
  TableRow,
  TableHeader,
  TableCell,
  Hue,
];
