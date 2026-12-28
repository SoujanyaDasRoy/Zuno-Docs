import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { fileIn } from '../library/files.ts';
import { library } from '../library/library.ts';
import { to } from '../library/links.ts';
import { Icon } from '../ui/Icon.tsx';
import { shown } from '../ui/keys.ts';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { blockAt, copyBlock, kinds, moveBlock, removeBlock, turnBlock } from './blocks.ts';
import { isFilm } from './figure.ts';
import { isFormula } from './formula.ts';
import { writeFormula } from './FormulaBox.tsx';
import { bodyOf, floats, startsPage, turnPage } from './pages.ts';
import { describePicture } from './Picture.tsx';

/** Everything you can do with a whole block. */
export function blockItems(editor: Editor, pos: number): MenuItem[] {
  const now = editor.state.doc.nodeAt(pos);
  if (!now) return [];
  const type = now.type.name;
  const c = () => editor.chain().focus();
  /** Table changes act on the cell with the cursor, so put it in the last cell unless it is already in this table. */
  const inTable = () => {
    const { from } = editor.state.selection;
    const end = pos + now.nodeSize;
    return from > pos && from < end ? c() : c().setTextSelection(end - 4);
  };
  const file = fileIn({ type, attrs: now.attrs });
  const inAssets: MenuItem[] =
    file && library().files.has(file) ? [{ text: 'Show in Assets', icon: 'images', pick: () => (location.hash = to.asset(file)) }, 'line'] : [];
  const own: MenuItem[] =
    type === 'table'
      ? [
          { text: 'Add a row', icon: 'plus', pick: () => inTable().addRowAfter().run() },
          { text: 'Add a column', icon: 'plus', pick: () => inTable().addColumnAfter().run() },
          { text: 'Remove a row', icon: 'minus', pick: () => inTable().deleteRow().run() },
          { text: 'Remove a column', icon: 'minus', pick: () => inTable().deleteColumn().run() },
          'line',
        ]
      : type === 'figure'
        ? [
            {
              text: `Describe this ${isFilm(now.attrs) ? 'video' : 'picture'}`,
              icon: 'eye',
              pick: () => describePicture(pos),
            },
            ...(inAssets.length ? inAssets : ['line' as const]),
          ]
        : now.isAtom
          ? isFormula(now)
            ? [{ text: 'Change the formula', icon: 'pencil', pick: () => writeFormula(editor, pos) }, 'line']
            : inAssets
          : [
              ...kinds
                .filter((k) => k.turn)
                .map((k): MenuItem => ({ text: k.name, icon: k.icon, pick: () => turnBlock(editor, pos, k) })),
              'line',
            ];
  return [
    ...own,
    { text: 'Move up', icon: 'arrow-up', keys: shown('up'), pick: () => moveBlock(editor, pos, -1) },
    { text: 'Move down', icon: 'arrow-down', keys: shown('down'), pick: () => moveBlock(editor, pos, 1) },
    ...(type === 'pageBreak'
      ? []
      : [
          {
            text: 'Start on a new page',
            icon: 'separator-horizontal' as const,
            on: startsPage(editor.state.doc, pos),
            pick: () => turnPage(editor, pos),
          },
        ]),
    { text: 'Duplicate', icon: 'copy', pick: () => copyBlock(editor, pos) },
    { text: 'Delete', icon: 'trash-2', red: true, pick: () => removeBlock(editor, pos) },
  ];
}

/** The same for the block with the cursor. */
export const BlockMenu = ({ editor, size = 16 }: { editor: Editor; size?: 16 | 20 }) => (
  <Menu label="This block" className="btn icon" items={() => blockItems(editor, blockAt(editor))}>
    <Icon name="grip-vertical" size={size} />
  </Menu>
);

/** The two buttons beside the block you point at: add one below, or move and change this one. */
export function Handle({ editor }: { editor: Editor }) {
  /** The block, how far down its buttons go, and which part of it to light up while its menu is open. */
  const [spot, setSpot] = useState<{ pos: number; top: number; part: Record<'top' | 'height' | 'left' | 'width', number> } | null>(null);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const text = editor.view.dom;
    const stage = text.closest('.stage')!;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || box.current?.contains(e.target as Node) || box.current?.querySelector('[aria-expanded="true"]'))
        return;
      const area = text.getBoundingClientRect();
      const at = (x: number) => document.elementFromPoint(x, e.clientY)?.closest<HTMLElement>('.ProseMirror > *');
      const within = e.clientX > area.left && e.clientX < area.right;
      const block = within ? at(e.clientX) : (at(area.left + 24) ?? at(area.left + area.width / 2));
      if (!block || !text.contains(block)) return;
      const inside = editor.state.doc.resolve(editor.view.posAtDOM(block, 0));
      const pos = inside.depth ? inside.before(1) : inside.pos;
      if (!editor.state.doc.nodeAt(pos)) return;
      const body = bodyOf(block);
      const style = getComputedStyle(body);
      const first = (parseFloat(style.lineHeight) - 26) / 2 || 0;
      const all = body.getBoundingClientRect();
      const zoom = all.height / body.offsetHeight || 1;
      // A block can go on on the next page. Then this is about the part you point at.
      let from = 0;
      let to = body.offsetHeight;
      for (const gap of block.querySelectorAll('[data-page]')) {
        const { top, bottom } = gap.getBoundingClientRect();
        if (e.clientY >= bottom) from = (bottom - all.top) / zoom;
        else to = Math.min(to, (top - all.top) / zoom);
      }
      const down = from + Math.max(0, first) + parseFloat(style.paddingTop);
      // A picture that stands beside its first line leaves it less room.
      let { left, right } = all;
      for (const pic of text.querySelectorAll<HTMLElement>('.fig.beside > .fig-f')) {
        const its = pic.getBoundingClientRect();
        const line = all.top + down * zoom + 1;
        if (pic === body || !floats(pic) || line < its.top || line > its.bottom) continue;
        if (its.left < area.left + 2) left = Math.max(left, its.right + 26 * zoom);
        else right = Math.min(right, its.left - 26 * zoom);
      }
      const next = {
        pos,
        top: body.offsetTop + down,
        part: { top: body.offsetTop + from, height: to - from, left: (left - area.left) / zoom, width: (right - left) / zoom },
      };
      setSpot((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    const away = () => !box.current?.querySelector('[aria-expanded="true"]') && setSpot(null);
    stage.addEventListener('pointermove', move as EventListener);
    stage.addEventListener('pointerleave', away);
    editor.on('update', away);
    return () => {
      stage.removeEventListener('pointermove', move as EventListener);
      stage.removeEventListener('pointerleave', away);
      editor.off('update', away);
    };
  }, [editor]);

  if (!spot) return null;
  const { pos, part } = spot;
  /** Not in the margin but on the page, over a picture or some words. */
  const over = part.left > 2;
  // A table has its own grips right beside it.
  const away = over ? 2 : editor.state.doc.nodeAt(pos)?.type.name === 'table' ? 30 : 8;
  const node = () => editor.state.doc.nodeAt(pos);

  const add = () => {
    const now = node();
    if (!now) return;
    const empty = now.type.name === 'paragraph' && !now.content.size;
    const at = empty ? pos : pos + now.nodeSize;
    const chain = editor.chain().focus();
    if (!empty) chain.insertContentAt(at, { type: 'paragraph' });
    chain
      .setTextSelection(at + 1)
      .insertContent('/')
      .run();
  };

  const drag = (e: DragEvent) => {
    const { view } = editor;
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
    const slice = view.state.selection.content();
    const { dom, text } = view.serializeForClipboard(slice);
    e.dataTransfer.clearData();
    e.dataTransfer.setData('text/html', dom.innerHTML);
    e.dataTransfer.setData('text/plain', text);
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setDragImage(view.nodeDOM(pos) as Element, 0, 0);
    view.dragging = { slice, move: true };
  };

  return (
    <>
      <span ref={box} className={over ? 'hand near' : 'hand'} style={{ top: spot.top, right: `calc(100% + ${away - part.left}px)` }}>
        <button type="button" className="btn ghost icon" aria-label="Add a block below" title="Add a block below" tabIndex={-1} onClick={add}>
          <Icon name="plus" />
        </button>
        <Menu
          label="Drag to move, or click to change this block"
          align="start"
          tabIndex={-1}
          items={() => blockItems(editor, pos)}
          draggable
          onDragStart={drag}
          onDragEnd={() => {
            editor.view.dragging = null;
          }}
        >
          <Icon name="grip-vertical" />
        </Menu>
      </span>
      <span className="held" style={part} />
    </>
  );
}
