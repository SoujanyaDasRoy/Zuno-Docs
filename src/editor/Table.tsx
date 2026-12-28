import type { Editor } from '@tiptap/core';
import { Selection } from '@tiptap/pm/state';
import { addColumn, addRow, CellSelection, isInTable, selectedRect, TableMap } from '@tiptap/pm/tables';
import { useEditorState } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { count } from '../library/text.ts';
import { Yes } from '../ui/bits.tsx';
import { useMedia } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Popup } from '../ui/Popup.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { shared } from '../ui/shared.ts';
import { toast } from '../ui/Toast.tsx';
import { Big, Tray } from '../ui/Tray.tsx';
import { between, copyColumns, copyRows, dropColumns, dropRows, headed, HUES, pullEdge, setShares, sharesOf } from './tables.ts';
import { Tool } from './Tool.tsx';

/** What you can do with a table: a bar above it, grips and edges around it, and a panel at the bottom of a phone. */

/** Whether the panel of a phone is open. While it is, a tap picks cells instead of starting to write. */
export const tabling = shared(false);

/** The cells you are in: those you selected, or the one with the cursor. Rows and columns count from 0. */
function cellsAt({ state, isEditable }: Editor) {
  // A picture in a cell has a bar of its own.
  if (!isEditable || !isInTable(state) || state.selection.$from.parent.type.name === 'figure' || 'node' in state.selection) return null;
  const { map, table, tableStart, top, bottom, left, right } = selectedRect(state);
  const cells = map.cellsInRect({ top, bottom, left, right }).map((cell) => table.nodeAt(cell)!);
  const hues = new Set(cells.map((cell) => cell.attrs.hue as string | null));
  const picked = state.selection instanceof CellSelection;
  return {
    pos: tableStart - 1,
    top,
    bottom,
    left,
    right,
    rows: map.height,
    columns: map.width,
    many: cells.length,
    /** How many places a single cell takes. */
    size: cells.length === 1 ? (bottom - top) * (right - left) : 1,
    hue: hues.size === 1 ? [...hues][0] : undefined,
    head: !top && headed(table),
    picked,
    words: !picked && !state.selection.empty,
  };
}
type Cells = NonNullable<ReturnType<typeof cellsAt>>;

/** No column can be pulled thinner than this. editor.css has it too. */
const LEAST = 56;

/** Where the parts of a table are on the screen. */
function measure({ view }: Editor, { pos, top, bottom, left, right }: Cells) {
  const node = view.state.doc.nodeAt(pos);
  const outer = view.nodeDOM(pos) as HTMLElement | null;
  const table = outer?.querySelector?.('table');
  if (!node || !table) return null;
  const map = TableMap.get(node);
  if (bottom > map.height || right > map.width) return null;
  const at = (row: number, column: number) => map.map[row * map.width + column];
  const cell = (row: number, column: number) => (view.nodeDOM(pos + 1 + at(row, column)) as HTMLElement).getBoundingClientRect();
  const all = table.getBoundingClientRect();
  const [first, last] = [cell(top, left), cell(bottom - 1, right - 1)];
  const here = {
    left: Math.min(first.left, last.left),
    right: Math.max(first.right, last.right),
    top: first.top,
    bottom: Math.max(first.bottom, last.bottom),
  };
  // A table can go on on the next page. Then this is about the part you are in.
  const part = { top: all.top, bottom: all.bottom, ends: true };
  for (const gap of table.querySelectorAll('tr.gap')) {
    const space = gap.getBoundingClientRect();
    if (space.bottom <= here.top + 1) part.top = Math.max(part.top, space.bottom);
    else if (space.top >= here.bottom - 1) {
      part.bottom = Math.min(part.bottom, space.top);
      part.ends = false;
    }
  }
  // Where to put the handle of an edge: halfway down, or in a long table beside the cell you are in.
  const handle = part.bottom - part.top > 400 ? (first.top + first.bottom) / 2 : (part.top + part.bottom) / 2;
  const rtl = getComputedStyle(table).direction === 'rtl';
  /** The edge after each column but the last. One inside a cell that is joined in every row can't be seen. */
  const edges: { column: number; x: number }[] = [];
  for (let column = 0; column < map.width - 1; column++) {
    for (let row = 0; row < map.height; row++) {
      if (at(row, column) === at(row, column + 1)) continue;
      const { left: x1, right: x2 } = cell(row, column);
      edges.push({ column, x: rtl ? x1 : x2 });
      break;
    }
  }
  const shares = () => {
    const places: (number | undefined)[] = Array(map.width + 1).fill(undefined);
    places[0] = 0;
    places[map.width] = 100;
    for (const { column, x } of edges) places[column + 1] = (100 * (rtl ? all.right - x : x - all.left)) / all.width;
    return sharesOf(node) ?? between(places);
  };
  return { table, outer: outer!.getBoundingClientRect(), all, here, part, handle, rtl, edges, shares };
}

// ---------- what the buttons do ----------

const stay = (e: MouseEvent) => e.preventDefault();

function select(editor: Editor, { pos, top, bottom, left, right, columns }: Cells, way: 'rowSelection' | 'colSelection') {
  const { doc, tr } = editor.state;
  const { map } = TableMap.get(doc.nodeAt(pos)!);
  const cell = (row: number, column: number) => doc.resolve(pos + 1 + map[row * columns + column]);
  editor.view.dispatch(tr.setSelection(CellSelection[way](cell(top, left), cell(bottom - 1, right - 1))));
  editor.commands.focus(undefined, { scrollIntoView: false });
}

/** Selects everything between two cells. */
function pickCells(editor: Editor, from: number, to: Element) {
  const head = editor.view.posAtDOM(to, 0) - 1;
  editor.commands.setCellSelection({ anchorCell: from, headCell: head });
}

function join(editor: Editor) {
  if (!editor.can().mergeCells()) toast('One of these cells is joined with one outside. Split that first.');
  else editor.chain().focus().mergeCells().run();
}

/** Adds one at the end, and puts the cursor in it. */
function extend(editor: Editor, pos: number, way: 'row' | 'column') {
  const { state, view } = editor;
  const table = state.doc.nodeAt(pos)!;
  const map = TableMap.get(table);
  const rect = { map, table, tableStart: pos + 1, top: 0, bottom: map.height, left: 0, right: map.width };
  view.dispatch(way === 'row' ? addRow(state.tr, rect, map.height) : addColumn(state.tr, rect, map.width));
  const next = TableMap.get(view.state.doc.nodeAt(pos)!);
  const cell = way === 'row' ? next.map[(next.height - 1) * next.width] : next.map[next.width - 1];
  editor
    .chain()
    .setTextSelection(pos + 1 + cell + 2)
    .focus()
    .run();
}

/** Makes the last of the selected columns wider or thinner. Its neighbour gives or takes the difference. */
function widen(editor: Editor, now: Cells, by: number) {
  const seen = measure(editor, now);
  if (!seen) return;
  const mine = now.right - 1;
  const least = (100 * LEAST) / seen.table.offsetWidth;
  const last = mine === now.columns - 1;
  const next = pullEdge(seen.shares(), last ? mine - 1 : mine, last ? -by : by, least);
  editor.view.dispatch(setShares(editor.state.tr, now.pos, next));
}

const rowItems = (editor: Editor, now: Cells): MenuItem[] => {
  const c = () => editor.chain().focus();
  return [
    ...(now.head ? [] : [{ text: 'Add above', icon: 'arrow-up' as const, pick: () => c().addRowBefore().run() }]),
    { text: 'Add below', icon: 'arrow-down', pick: () => c().addRowAfter().run() },
    { text: 'Duplicate', icon: 'copy', pick: () => (copyRows(editor), editor.commands.focus()) },
    'line',
    { text: 'Delete', icon: 'trash-2', red: true, pick: () => (dropRows(editor), editor.commands.focus()) },
  ];
};
const columnItems = (editor: Editor, now: Cells): MenuItem[] => {
  const c = () => editor.chain().focus();
  const back = measure(editor, now)?.rtl;
  return [
    { text: 'Add before', icon: back ? 'arrow-right' : 'arrow-left', pick: () => c().addColumnBefore().run() },
    { text: 'Add after', icon: back ? 'arrow-left' : 'arrow-right', pick: () => c().addColumnAfter().run() },
    { text: 'Duplicate', icon: 'copy', pick: () => (copyColumns(editor), editor.commands.focus()) },
    ...(now.columns > 1
      ? [
          'line' as const,
          { text: 'Wider', icon: 'plus' as const, pick: () => (widen(editor, now, 5), editor.commands.focus()) },
          { text: 'Narrower', icon: 'minus' as const, pick: () => (widen(editor, now, -5), editor.commands.focus()) },
        ]
      : []),
    'line',
    { text: 'Delete', icon: 'trash-2', red: true, pick: () => (dropColumns(editor), editor.commands.focus()) },
  ];
};

function Wells({ editor, hue }: { editor: Editor; hue: string | null | undefined }) {
  return (
    <div className="wells" role="group" aria-label="Colour of the cells">
      {[[null, 'No colour'] as const, ...Object.entries(HUES)].map(([id, name]) => (
        <button
          key={name}
          type="button"
          className={id ? `c-${id}` : 'none'}
          aria-label={name}
          title={name}
          aria-pressed={id === hue}
          onMouseDown={stay}
          onClick={() => editor.commands.setCellAttribute('hue', id)}
        >
          {id === hue && <Yes />}
        </button>
      ))}
    </div>
  );
}

// ---------- on the table ----------

export function TableTools({ editor, near, phone }: { editor: Editor; near: boolean; phone: boolean }) {
  const now = useEditorState({ editor, selector: ({ editor: e }) => cellsAt(e) });
  const panel = tabling.use();
  const touch = useMedia('(pointer: coarse)');
  /** Everything steps aside while you write, and comes back when you move the mouse. */
  const [writing, setWriting] = useState(false);
  /** The first of the cells to join, while you choose the last one. */
  const [first, setFirst] = useState<number | null>(null);
  /** The text at the last tap. Once you changed something with the cells you picked, the next tap starts over. */
  const before = useRef(editor.state.doc);
  const on = !!now && (phone ? panel : near);

  useEffect(() => {
    const { dom } = editor.view;
    const write = () => setWriting(true);
    // A browser also says the mouse moved when the page moved under it.
    const move = (e: globalThis.PointerEvent) => (e.type === 'pointerdown' || e.movementX || e.movementY) && setWriting(false);
    dom.addEventListener('beforeinput', write);
    addEventListener('pointermove', move);
    addEventListener('pointerdown', move);
    return () => {
      dom.removeEventListener('beforeinput', write);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', move);
    };
  }, [editor]);

  useEffect(() => {
    if (!on) return setFirst(null);
    if (!phone && first === null) return;
    const { dom } = editor.view;
    const press = (e: globalThis.MouseEvent) => {
      const cell = (e.target as Element).closest('td, th');
      const table = editor.view.nodeDOM(now.pos) as HTMLElement;
      setFirst(null);
      if (!cell || cell.closest('.again, .gap') || !table.contains(cell)) return;
      e.preventDefault();
      e.stopPropagation();
      if (phone) {
        // The first tap picks one cell, the next one everything up to there.
        const { doc } = editor.state;
        const { map } = TableMap.get(doc.nodeAt(now.pos)!);
        const over = now.many > 1 || before.current !== doc;
        before.current = doc;
        pickCells(editor, over ? editor.view.posAtDOM(cell, 0) - 1 : now.pos + 1 + map[now.top * now.columns + now.left], cell);
      } else {
        pickCells(editor, first!, cell);
        join(editor);
      }
    };
    dom.addEventListener('mousedown', press, true);
    return () => dom.removeEventListener('mousedown', press, true);
  }, [editor, on, phone, first, now]);

  useEffect(() => void (before.current = editor.state.doc), [editor, on]);

  const shy = writing && !now?.picked && first === null;
  const start = () => {
    if (now!.many > 1) return join(editor);
    const { map } = TableMap.get(editor.state.doc.nodeAt(now!.pos)!);
    setFirst(now!.pos + 1 + map[now!.top * now!.columns + now!.left]);
  };
  return (
    <>
      {on && <Around key={now.pos} editor={editor} now={now} shy={shy} phone={phone} />}
      <AnimatePresence>
        {on && !phone && !now.words && (
          <Popup
            key="bar"
            className={shy ? 'kit shy' : 'kit'}
            role="toolbar"
            aria-label="Table"
            side="above"
            at={() => {
              const seen = editor.isDestroyed ? null : measure(editor, now);
              // Clear of the grip above the column.
              return seen && new DOMRect(seen.outer.left, seen.part.top - 16, seen.outer.width, seen.part.bottom - seen.part.top + 34);
            }}
            onKeyDown={(e) => e.key === 'Escape' && (setFirst(null), editor.commands.focus())}
          >
            {first !== null ? (
              <>
                <span className="mut">{touch ? 'Tap' : 'Click'} the last cell to join.</span>
                <Tool label="Cancel" onClick={() => setFirst(null)}>
                  Cancel
                </Tool>
              </>
            ) : (
              <>
                {now.size > 1 ? (
                  <Tool icon="cells-split" label="Split this cell again" onClick={() => editor.chain().focus().splitCell().run()}>
                    Split
                  </Tool>
                ) : (
                  <Tool icon="cells-merge" label="Join cells into one" off={now.rows * now.columns < 2} onClick={start}>
                    Join cells
                  </Tool>
                )}
                <span className="vsep" />
                <Wells editor={editor} hue={now.hue} />
                <span className="vsep" />
                <Menu label="Row" className="btn" align="start" items={() => rowItems(editor, now)}>
                  <Icon name="rows-3" />
                  Row
                  <Icon name="chevron-down" size={14} />
                </Menu>
                <Menu label="Column" className="btn" align="start" items={() => columnItems(editor, now)}>
                  <Icon name="columns-2" />
                  Column
                  <Icon name="chevron-down" size={14} />
                </Menu>
              </>
            )}
          </Popup>
        )}
      </AnimatePresence>
    </>
  );
}

/** Grips to pick a whole row or column, edges to pull, and strips that add one. */
function Around({ editor, now, shy, phone }: { editor: Editor; now: Cells; shy: boolean; phone: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const [, again] = useState('');
  const seen = layer.current && !editor.isDestroyed ? measure(editor, now) : null;

  // Draws once more when anything on the page moved.
  const look = () => {
    const next = editor.isDestroyed ? null : measure(editor, now);
    again(JSON.stringify([next, layer.current?.getBoundingClientRect()]));
  };
  const latest = useRef(look);
  latest.current = look;
  useLayoutEffect(() => latest.current());
  useEffect(() => {
    const { dom } = editor.view;
    const check = () => latest.current();
    const sized = new ResizeObserver(check);
    sized.observe(dom);
    editor.on('transaction', check);
    // A table with many columns scrolls sideways.
    dom.addEventListener('scroll', check, true);
    return () => {
      sized.disconnect();
      editor.off('transaction', check);
      dom.removeEventListener('scroll', check, true);
    };
  }, [editor]);

  const base = layer.current?.getBoundingClientRect();
  if (!seen || !base) return <div ref={layer} className="around" />;
  const zoom = base.width / layer.current!.offsetWidth || 1;
  const x = (value: number) => (value - base.left) / zoom;
  const y = (value: number) => (value - base.top) / zoom;
  const { here, part, outer, all, rtl, edges } = seen;
  const [from, to] = [Math.max(outer.left, all.left), Math.min(outer.right, all.right)];
  const within = (value: number) => value > from - 2 && value < to + 2;
  const tall = { top: y(part.top), height: (part.bottom - part.top) / zoom };
  const at = { '--at': `${(seen.handle - part.top) / zoom}px` };
  /** The edge you most likely want: after the cells you are in, or before them if they are the last. */
  const mine = now.right < now.columns ? now.right - 1 : now.left - 1;

  const pull = (column: number) => (e: PointerEvent<HTMLElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const { table } = seen;
    const cols = [...table.querySelectorAll('col')];
    const old = seen.shares();
    const least = (100 * LEAST) / table.offsetWidth;
    let next = old;
    el.onpointermove = (move) => {
      next = pullEdge(old, column, (100 * (rtl ? e.clientX - move.clientX : move.clientX - e.clientX)) / all.width, least);
      table.classList.add('shared');
      cols.forEach((col, i) => (col.style.width = `${next[i]}%`));
      look();
    };
    el.onlostpointercapture = () => {
      el.onpointermove = null;
      // Written once, when you let go. So one undo takes it back.
      if (next !== old) editor.view.dispatch(setShares(editor.state.tr, now.pos, next));
    };
  };

  return (
    <div ref={layer} className={shy ? 'around shy' : 'around'}>
      {!now.picked && <i className="in" style={{ left: x(here.left), top: y(here.top), width: (here.right - here.left) / zoom, height: (here.bottom - here.top) / zoom }} />}
      {edges.map(
        ({ column, x: place }) =>
          within(place) &&
          (!phone || column === mine) && (
            <span key={column} className={column === mine ? 'pull now' : 'pull'} style={{ left: x(place), ...tall, ...at }} aria-hidden="true" onPointerDown={pull(column)} />
          ),
      )}
      {!phone && (
        <>
          {within((here.left + here.right) / 2) && (
            <button
              type="button"
              tabIndex={-1}
              className={now.picked && !now.top && now.bottom === now.rows ? 'grasp top now' : 'grasp top'}
              aria-label="Select this column"
              title="Select this column"
              style={{ left: x((here.left + here.right) / 2), top: tall.top }}
              onMouseDown={stay}
              onClick={() => select(editor, now, 'colSelection')}
            >
              <Icon name="grip-horizontal" size={14} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            className={`grasp ${rtl ? 'end' : 'start'} ${now.picked && !now.left && now.right === now.columns ? 'now' : ''}`}
            aria-label="Select this row"
            title="Select this row"
            style={{ left: x(rtl ? to : from), top: y((here.top + here.bottom) / 2) }}
            onMouseDown={stay}
            onClick={() => select(editor, now, 'rowSelection')}
          >
            <Icon name="grip-vertical" size={14} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            className={`more-of ${rtl ? 'start' : 'end'}`}
            aria-label="Add a column"
            title="Add a column"
            style={{ left: x(rtl ? from : to), ...tall }}
            onMouseDown={stay}
            onClick={() => extend(editor, now.pos, 'column')}
          >
            <Icon name="plus" size={14} />
          </button>
          {part.ends && (
            <button
              type="button"
              tabIndex={-1}
              className="more-of below"
              aria-label="Add a row"
              title="Add a row"
              style={{ left: x(from), width: (to - from) / zoom, top: y(part.bottom) }}
              onMouseDown={stay}
              onClick={() => extend(editor, now.pos, 'row')}
            >
              <Icon name="plus" size={14} />
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ---------- on a phone ----------

type Tab = 'cells' | 'row' | 'column';

export function TableTray({ editor }: { editor: Editor }) {
  const open = tabling.use();
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const cells = open ? cellsAt(e) : null;
      return cells && { ...cells, share: measure(e, cells)?.shares()[cells.right - 1] ?? 100 };
    },
  });
  const [tab, setTab] = useState<Tab>('cells');
  useEffect(() => () => tabling.set(false), []);
  useEffect(() => {
    if (!open) return;
    if (!now) return tabling.set(false);
    // The keyboard makes way for the panel. The cell with the cursor becomes the one you picked.
    if (!now.picked) {
      const { map } = TableMap.get(editor.state.doc.nodeAt(now.pos)!);
      const cell = now.pos + 1 + map[now.top * now.columns + now.left];
      editor.chain().setCellSelection({ anchorCell: cell }).blur().run();
    }
  }, [open, now, editor]);
  if (!open || !now) return <AnimatePresence />;

  return (
    <AnimatePresence>
      <Tray
        key="table"
        label="Table"
        about={() => {
          const table = editor.view.nodeDOM(now.pos) as HTMLElement;
          const fits = table.offsetHeight < table.closest('.stage')!.clientHeight - 60;
          return fits ? table : table.querySelector('.selectedCell');
        }}
        onClose={() => {
          tabling.set(false);
          const { doc, selection, tr } = editor.state;
          editor.view.dispatch(tr.setSelection(Selection.near(doc.resolve(selection.from))));
        }}
      >
        <Segmented
          label="What to change"
          value={tab}
          options={[
            { value: 'cells', text: 'Cells' },
            { value: 'row', text: 'Row' },
            { value: 'column', text: 'Column' },
          ]}
          onPick={setTab}
        />
        {tab === 'cells' && (
          <>
            {now.size > 1 ? (
              <button type="button" className="btn outline full" onClick={() => editor.commands.splitCell()}>
                <Icon name="cells-split" size={20} />
                Split into {count(now.size, 'cell')}
              </button>
            ) : (
              <button type="button" className="btn outline full" disabled={now.many < 2} onClick={() => join(editor)}>
                <Icon name="cells-merge" size={20} />
                {now.many < 2 ? 'Tap another cell to join them' : `Join these ${count(now.many, 'cell')}`}
              </button>
            )}
            <h3 className="lab">Colour</h3>
            <Wells editor={editor} hue={now.hue} />
          </>
        )}
        {tab === 'row' && (
          <div className="slabs">
            <Big icon="arrow-up" text="Add above" off={now.head} onClick={() => editor.commands.addRowBefore()} />
            <Big icon="arrow-down" text="Add below" onClick={() => editor.commands.addRowAfter()} />
            <Big icon="copy" text="Duplicate" onClick={() => copyRows(editor)} />
            <Big icon="trash-2" text="Delete" red onClick={() => dropRows(editor)} />
          </div>
        )}
        {tab === 'column' && (
          <>
            <div className="slabs">
              <Big icon="arrow-left" text="Add before" onClick={() => editor.commands.addColumnBefore()} />
              <Big icon="arrow-right" text="Add after" onClick={() => editor.commands.addColumnAfter()} />
              <Big icon="copy" text="Duplicate" onClick={() => copyColumns(editor)} />
              <Big icon="trash-2" text="Delete" red onClick={() => dropColumns(editor)} />
            </div>
            <div className="pair">
              Width
              <span className="step">
                <Tool icon="minus" size={20} label="Narrower" off={now.columns < 2} onClick={() => widen(editor, now, -5)} />
                <b className="num">{Math.round(now.share)}%</b>
                <Tool icon="plus" size={20} label="Wider" off={now.columns < 2} onClick={() => widen(editor, now, 5)} />
              </span>
            </div>
          </>
        )}
      </Tray>
    </AnimatePresence>
  );
}
