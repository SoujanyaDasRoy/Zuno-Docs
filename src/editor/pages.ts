import { Extension, type Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { CM, fit, plain, spanOf, type Paper } from '../ui/paper.ts';
import { headed } from './tables.ts';

/**
 * Shares the text out over sheets of paper. The document itself doesn't change: its text stays one long column, and empty space pushes
 * whatever belongs on the next sheet down to it. The text is always measured as if there were no pages at all, and at one size, so the same
 * words are shared out the same way every time and on every screen.
 */

/** Browsers round, so this much too tall still fits. */
const SLACK = 0.5;

/** A sheet on the screen, the space around its text, and how far it lies from the next one. */
export type Sheet = Record<'width' | 'height' | 'top' | 'right' | 'bottom' | 'left' | 'apart', number>;
export function sheetOf(paper: Paper = plain, apart = 20): Sheet {
  const [width, height] = spanOf(paper);
  const { top, right, bottom, left } = fit(paper);
  return { width: width * CM, height: height * CM, top: top * CM, right: right * CM, bottom: bottom * CM, left: left * CM, apart };
}

/** A place where a block goes on on the next page. All heights are those of the text without pages. */
export type Cut = {
  y: number;
  /** The place in the document: a letter, a block inside a list or quote, or the row of a table. */
  pos: number;
  kind: 'text' | 'block' | 'row';
  /** Where the part before it ends, if there is space between the two. */
  end?: number;
  /** The height of what is said again on the new page: the head of a table. */
  again?: number;
  /** The table, quote or code this is in. Its background must not show between the sheets. */
  box?: number;
};
export type Block = {
  top: number;
  bottom: number;
  /** Never at the bottom of a page without the block after it. */
  stay?: boolean;
  /** Whatever comes after it starts a new page. */
  ends?: boolean;
  /** The last place above `limit` where this block can be cut. `from` is where the page starts. */
  cut?: (limit: number, from: number) => Cut | undefined;
};
/** A page: its first block, where it starts, and how much of it is used. */
export type Page = { first: number; top: number; used: number; cut?: Cut };

/** Which line starts the next page. Two lines or more stay together on either side. */
export function lineAt(lines: { top: number; bottom: number }[], limit: number, from: number): number | undefined {
  const full = lines.findIndex((line) => line.bottom > limit + SLACK);
  if (full < 0) return;
  const first = lines.findIndex((line) => line.top > from - 1);
  const at = Math.min(full, lines.length - 2);
  return at >= first + (first ? 1 : 2) ? at : undefined;
}

/** Where to cut something that is taller than a sheet of paper: above any line that `limit` would cut in two. */
export function above(lines: { top: number; bottom: number }[], limit: number, from: number): number {
  let y = limit;
  for (let line; (line = lines.find((l) => l.top < y - SLACK && l.bottom > y + SLACK)); y = line.top) if (line.top < (from + limit) / 2) return limit;
  return y;
}

/** Shares blocks out over pages with so much room. What stands above the first block, the title, is on page one. */
export function paginate(blocks: Block[], room: number): Page[] {
  const pages: Omit<Page, 'used'>[] = [{ first: 0, top: 0 }];
  for (let i = 0; i < blocks.length; ) {
    const page = pages[pages.length - 1];
    const block = blocks[i];
    const turn = (first: number, top: number, cut?: Cut) => {
      pages.push({ first, top, cut });
      i = first;
    };
    /** Whether anything stands above a block on this page. If not, moving it would leave the page empty. */
    const below = (k: number) => blocks[k].top > page.top + 1;
    if (blocks[i - 1]?.ends && page.first < i) {
      turn(i, block.top);
      continue;
    }
    const limit = page.top + room - (page.cut?.again ?? 0);
    if (!block.ends && block.bottom > limit + SLACK) {
      const cut = block.cut?.(limit, page.top);
      if (cut && cut.y > page.top + 1) {
        turn(i, cut.y, cut);
        continue;
      }
      let first = i;
      while (blocks[first - 1]?.stay && below(first - 1)) first--;
      if (below(first)) {
        turn(first, blocks[first].top);
        continue;
      }
      // Taller than a page, and it can't be cut: its page gets longer.
    }
    i++;
  }
  return pages.map((page, n) => {
    const next = pages[n + 1];
    const bottoms = blocks.slice(page.first, next?.first).map((block) => (block.ends ? 0 : block.bottom));
    return { ...page, used: (page.cut?.again ?? 0) + (next?.cut?.end ?? next?.cut?.y ?? Math.max(page.top, ...bottoms)) - page.top };
  });
}

export const heightOf = (page: Page, sheet: Sheet) => Math.max(sheet.height, page.used + sheet.top + sheet.bottom);

// ---------- page breaks ----------

export const startsPage = (doc: Node, pos: number) => doc.resolve(pos).nodeBefore?.type.name === 'pageBreak';

/** Makes a block start on a new page, or stop doing so. */
export function turnPage(editor: Editor, pos: number) {
  const { doc, tr, schema } = editor.state;
  editor.view.dispatch(startsPage(doc, pos) ? tr.delete(pos - 1, pos) : tr.insert(pos, schema.nodes.pageBreak.create()));
}

/** Ends the page at the cursor. What stands after it goes to the next page, or an empty line does. */
export function breakPage(editor: Editor) {
  const { tr, schema, selection } = editor.state;
  const { $to } = selection;
  let at = $to.depth ? $to.after(1) : $to.pos;
  if ($to.depth === 1 && $to.parent.type.name !== 'figure' && $to.parentOffset < $to.parent.content.size) {
    if ($to.parentOffset) tr.split($to.pos);
    at = $to.parentOffset ? $to.pos + 1 : $to.before(1);
  }
  tr.insert(at, schema.nodes.pageBreak.create());
  if (!tr.doc.nodeAt(at + 1)) tr.insert(at + 1, schema.nodes.paragraph.create());
  editor.view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(at + 1))).scrollIntoView());
  editor.commands.focus();
}

// ---------- which pages show ----------

type Layout = {
  sheet: Sheet | null;
  marks: DecorationSet;
  /** Close up: where page two and every page after it start. */
  near?: number[];
};
export const key = new PluginKey<Layout>('pages');
const off: Layout = { sheet: null, marks: DecorationSet.empty };

/**
 * Shows the text on sheets of paper, or as a single long canvas. Close up on a phone it is a canvas that knows its pages: they end where they
 * did on paper, because lines that fit the screen say nothing about what fits on a sheet.
 */
export function showPages(editor: Editor, paper: Sheet | 'near' | null) {
  const { doc, tr } = editor.state;
  const now = key.getState(editor.state)!;
  if (paper === 'near' ? now.near : !now.near && JSON.stringify(now.sheet) === JSON.stringify(paper)) return;
  const next = paper === 'near' ? closeUp(doc, startsOf(editor.state) ?? []) : paper ? { sheet: paper, marks: now.marks } : off;
  editor.view.dispatch(tr.setMeta(key, next).setMeta('addToHistory', false));
}

/** Where page two and every page after it start in the text. Nothing in Canvas, which has no pages. */
export function startsOf(state: EditorState): number[] | undefined {
  const { sheet, marks, near } = key.getState(state) ?? off;
  return sheet ? marks.find(undefined, undefined, (spec) => spec.page).map((mark) => mark.from) : near;
}

function closeUp(doc: Node, starts: number[]): Layout {
  const all = [...starts];
  doc.forEach((node, pos) => node.type.name === 'pageBreak' && all.push(pos + 1));
  const { from } = Selection.atStart(doc);
  const { to } = Selection.atEnd(doc);
  // A page without words is gone.
  const near = [...new Set(all)].sort((a, b) => a - b).filter((pos) => pos > from && pos < to);
  return { sheet: null, near, marks: DecorationSet.create(doc, near.map((pos, i) => gap(doc, pos, i + 1))) };
}

/** What you write moves the ends of the pages along. The one after a page break stays with its page break. */
const follow = (starts: number[], tr: Transaction) =>
  closeUp(tr.doc, starts.filter((pos) => !startsPage(tr.before, pos)).map((pos) => tr.mapping.map(pos, -1)));

/** The space before a page, wherever it starts: between two blocks, in the middle of some text, or between the rows of a table. */
function gap(doc: Node, pos: number, page: number) {
  const { parent } = doc.resolve(pos);
  let columns = 0;
  if (parent.type.name === 'table') parent.child(0).forEach((cell) => void (columns += cell.attrs.colspan));
  const make = () => {
    const el = document.createElement(columns ? 'tr' : 'span');
    if (columns) el.appendChild(document.createElement('td')).colSpan = columns;
    el.className = 'gap';
    el.dataset.page = String(page);
    el.style.cssText = space(page);
    el.setAttribute('aria-hidden', 'true');
    return el;
  };
  // The end of a page and the start of the next can be one place in the text. `relaxedSide` lets the cursor stand at either.
  return Decoration.widget(pos, make, { side: -2, relaxedSide: true, page, key: `gap ${page} ${columns}` });
}
/** Each page has a variable that says how much empty space comes before it. They sit on the sheet, so filling them in isn't a change to the text. */
const space = (page: number) => `--gap: var(--g${page})`;

// ---------- measuring ----------

/** What you see of a block. A picture with text beside it floats out of its block, which has no height then. */
export const bodyOf = (block: HTMLElement) => block.querySelector<HTMLElement>(':scope > .fig-f') ?? block;
export const floats = (body: HTMLElement) => getComputedStyle(body).float !== 'none';

const sheetBox = (view: EditorView) => view.dom.closest<HTMLElement>('.sheet')!;
const zoomOf = (box: HTMLElement) => box.currentCSSZoom ?? (box.getBoundingClientRect().width / box.offsetWidth || 1);
/** Turns places on the screen into places on the paper, whatever the zoom. */
export function ruler(box: HTMLElement) {
  const { top } = box.getBoundingClientRect();
  const zoom = zoomOf(box);
  return { y: (screen: number) => (screen - top) / zoom, screen: (y: number) => top + y * zoom };
}

/**
 * Browsers round thin lines and the columns of a table to whole dots of the screen. Those are larger or smaller on another screen or at another
 * zoom, which can be enough to move a line to the next page. This is the zoom at which one dot is one pixel, as on paper: never a hair less, or
 * everything would be rounded down.
 */
export const dotZoom = () => 1.0000003 / devicePixelRatio;
/** Measures the text at that zoom, and puts it back. */
function atOneSize<T>(box: HTMLElement, sheet: Sheet, measured: () => T): T {
  const zoom = dotZoom() / zoomOf(box);
  if (Math.abs(zoom - 1) > 1e-6) {
    box.style.zoom = String(zoom);
    box.style.width = `${sheet.width}px`;
  }
  try {
    return measured();
  } finally {
    box.style.zoom = box.style.width = '';
  }
}

/** Paper can't scroll sideways. A table that is too wide for it gets thinner columns, so that none is cut off. */
function squeeze(view: EditorView) {
  const tables = [...view.dom.querySelectorAll('.tableWrapper')];
  for (const table of tables) table.classList.remove('tight');
  const wide = tables.filter((table) => table.scrollWidth > table.clientWidth + 1);
  for (const table of wide) table.classList.add('tight');
}

function measure(view: EditorView, sheet: Sheet): Block[] {
  const { y, screen } = ruler(sheetBox(view));
  const room = sheet.height - sheet.top - sheet.bottom;
  const el = (pos: number) => view.nodeDOM(pos) as HTMLElement;
  const place = (pos: number) => {
    const { top, bottom } = bodyOf(el(pos)).getBoundingClientRect();
    return { top: y(top) - sheet.top, bottom: y(bottom) - sheet.top };
  };

  const cutLines = (node: Node, pos: number, limit: number, from: number): Cut | undefined => {
    // What stands above code, its language and the button to copy it, isn't a line of its own.
    const text = node.type.name === 'codeBlock' ? el(pos).querySelector('code')! : el(pos);
    // An equation counts as one tall letter, whatever is inside. So does a link to a document, even if its name takes several lines.
    const tall = [...text.querySelectorAll('.eq, .ref')];
    const rects = tall.map((eq) => eq.getBoundingClientRect());
    [text, ...tall].forEach((start, i) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      if (i) range.setStartAfter(start);
      if (tall[i]) range.setEndBefore(tall[i]);
      rects.push(...range.getClientRects());
    });
    // Letters on one line can differ in height, so go by their middles.
    const letters: { top: number; bottom: number }[] = [];
    for (const { top, bottom } of rects.filter((r) => r.height).sort((a, b) => a.top + a.bottom - b.top - b.bottom)) {
      const last = letters.at(-1);
      if (last && ((top + bottom) / 2 < last.bottom || (last.top + last.bottom) / 2 > top)) {
        last.top = Math.min(last.top, top);
        last.bottom = Math.max(last.bottom, bottom);
      } else letters.push({ top, bottom });
    }
    // One line ends and the next begins halfway between their letters.
    const between = (i: number) => y((letters[i].bottom + letters[i + 1].top) / 2) - sheet.top;
    const all = place(pos);
    const lines = letters.map((_, i) => ({
      top: i ? between(i - 1) : all.top,
      bottom: i < letters.length - 1 ? between(i) : all.bottom,
    }));
    const at = lineAt(lines, limit, from);
    if (at === undefined) return;
    // The first letter below that line. Letters may go left or right, but never up again.
    const edge = screen(lines[at].top + sheet.top);
    let low = pos + 1;
    let high = low + node.content.size;
    while (low < high) {
      const middle = (low + high) >> 1;
      const letter = view.coordsAtPos(middle, 1);
      if ((letter.top + letter.bottom) / 2 > edge) high = middle;
      else low = middle + 1;
    }
    return { y: lines[at].top, pos: low, kind: 'text' };
  };

  // ponytail: rows that one cell joins stay together, so when they fill more than a page the sheet gets longer. Cut through the cell if people need it.
  const cutRows = (table: Node, pos: number, limit: number, from: number): Cut | undefined => {
    const head = place(pos + 1);
    const again = headed(table) && head.bottom - head.top < room / 2 ? head.bottom - head.top : 0;
    let found: Cut | undefined;
    /** Rows above this one are held together by a cell that is several rows high. */
    let held = again ? 2 : 1;
    table.forEach((row, offset, i) => {
      const { top } = place(pos + 1 + offset);
      if (i >= held && top > from + 1 && top <= limit + SLACK) found = { y: top, pos: pos + 1 + offset, kind: 'row', again };
      row.forEach((cell) => (held = Math.max(held, i + cell.attrs.rowspan)));
    });
    return found;
  };

  const cutIn = (node: Node, pos: number, limit: number, from: number): Cut | undefined => {
    const { name } = node.type;
    const boxed = name === 'table' || name === 'blockquote' || name === 'codeBlock';
    // A quote or some code stays in one piece, unless it is taller than a page.
    if (boxed && name !== 'table') {
      const { top, bottom } = place(pos);
      if (bottom - top <= room) return;
    }
    let cut: Cut | undefined;
    if (name === 'paragraph' || name === 'codeBlock') cut = cutLines(node, pos, limit, from);
    else if (name === 'table') cut = cutRows(node, pos, limit, from);
    else if (!node.isTextblock)
      for (let i = 0, at = pos + 1, end = 0; i < node.childCount; at += node.child(i++).nodeSize) {
        const { top, bottom } = place(at);
        if (bottom <= limit + SLACK) {
          end = bottom;
          continue;
        }
        // Inside the part that doesn't fit, or else just above it.
        cut = cutIn(node.child(i), at, limit, from) ?? (i && top > from + 1 ? { y: top, end, pos: at, kind: 'block' } : undefined);
        break;
      }
    return cut && (boxed ? { ...cut, box: pos } : cut);
  };

  const blocks: Block[] = [];
  view.state.doc.forEach((node, pos) => {
    blocks.push({
      ...place(pos),
      stay: node.type.name === 'heading',
      ends: node.type.name === 'pageBreak',
      cut: (limit, from) => cutIn(node, pos, limit, from),
    });
  });
  return blocks;
}

// ---------- drawing ----------

function draw(view: EditorView, pages: Page[]): Decoration[] {
  const { doc } = view.state;
  const tops: number[] = [];
  doc.forEach((_, pos) => void tops.push(pos));
  const marks: Decoration[] = [];
  const node = (pos: number, attrs: Record<string, string>, spec: object) =>
    marks.push(Decoration.node(pos, pos + doc.nodeAt(pos)!.nodeSize, attrs, spec));
  const boxes = new Set<number>();
  pages.forEach(({ first, cut }, page) => {
    if (!page) return;
    if (!cut || cut.kind === 'block') {
      node(cut?.pos ?? tops[first], { class: 'tops', 'data-page': String(page), style: space(page) }, { page, key: `tops ${page}` });
    } else marks.push(gap(doc, cut.pos, page));
    if (cut?.again) {
      const table = doc.resolve(cut.pos).before();
      const head = () => {
        const row = (view.nodeDOM(table + 1) as HTMLElement).cloneNode(true) as HTMLElement;
        row.contentEditable = 'false';
        row.setAttribute('aria-hidden', 'true');
        row.classList.add('again');
        row.querySelectorAll('.selectedCell').forEach((cell) => cell.classList.remove('selectedCell'));
        return row;
      };
      const words = JSON.stringify(doc.nodeAt(table + 1)!.toJSON());
      marks.push(Decoration.widget(cut.pos, head, { side: -1, key: `head ${page} ${words}` }));
    }
    if (cut?.box !== undefined && !boxes.has(cut.box)) {
      boxes.add(cut.box);
      node(cut.box, { style: `clip-path: var(--box${page})` }, { key: `box ${page}` });
    }
  });
  return marks;
}

/** Fills the space before each page, so that it starts exactly at the top of its sheet. Says whether anything moved. */
function fill(view: EditorView, sheet: Sheet, pages: Page[]) {
  const { style } = sheetBox(view);
  const { y } = ruler(sheetBox(view));
  const starts = new Map<number, number>();
  for (const el of view.dom.querySelectorAll<HTMLElement>('[data-page]')) {
    const { top, bottom } = el.getBoundingClientRect();
    starts.set(Number(el.dataset.page), y(el.matches('.gap') ? bottom : top));
  }
  const boxes = new Map(pages.flatMap(({ cut }) => (cut?.box === undefined ? [] : [[cut.box, view.nodeDOM(cut.box) as HTMLElement]])));
  const boxTops = new Map([...boxes].map(([pos, el]) => [pos, y(el.getBoundingClientRect().top)]));
  const holes = new Map<number, { name: string; cuts: string }>();

  const set = (name: string, value: string) => style.getPropertyValue(name) !== value && style.setProperty(name, value);
  /** Where this page's text should start, and how far the spaces changed so far have moved everything after them. */
  let want = sheet.top;
  let moved = 0;
  let changed = false;
  pages.forEach((page, n) => {
    if (n) {
      want += heightOf(pages[n - 1], sheet) + sheet.apart;
      const name = `--g${n}`;
      const old = parseFloat(style.getPropertyValue(name)) || 0;
      const now = Math.max(0, old + want - starts.get(n)! - moved);
      const gap = Math.abs(now - old) < 0.02 ? old : Number(now.toFixed(2));
      const box = page.cut?.box;
      if (box !== undefined) {
        // This is the first change after the box began, so nothing inside it has moved it yet.
        if (!holes.has(box)) {
          holes.set(box, { name: `--box${n}`, cuts: '' });
          boxTops.set(box, boxTops.get(box)! + moved);
        }
        const bottom = want - boxTops.get(box)!;
        // The space has a line above and below it, which closes a table at the bottom of one page and opens it on the next.
        // The colour of a quote or of code goes on a little past its words.
        const air = page.cut!.kind === 'row' ? 0 : 7;
        const [a, b] = [bottom - gap - 1 + air, bottom - 1 - air].map((edge) => `${edge.toFixed(2)}px`);
        holes.get(box)!.cuts += `, -99px ${a}, -99px ${b}, calc(100% + 99px) ${b}, calc(100% + 99px) ${a}, -99px ${a}`;
      }
      moved += gap - old;
      changed ||= gap !== old;
      set(name, `${gap}px`);
    }
  });
  for (const { name, cuts } of holes.values()) {
    const all = '-99px -99px, calc(100% + 99px) -99px, calc(100% + 99px) calc(100% + 99px), -99px calc(100% + 99px), -99px -99px';
    set(name, `polygon(evenodd, ${all}${cuts})`);
  }
  return changed;
}

/** `onPages` hears how high each sheet is, whenever that changes. */
export const Pages = Extension.create<{ onPages: (heights: number[]) => void }>({
  name: 'pages',
  addOptions: () => ({ onPages: () => {} }),
  addProseMirrorPlugins() {
    const { onPages } = this.options;
    return [
      new Plugin<Layout>({
        key,
        state: {
          init: () => off,
          apply: (tr, old) => {
            const next: Layout | undefined = tr.getMeta(key);
            if (next || !tr.docChanged) return next ?? old;
            return old.near ? follow(old.near, tr) : old.sheet ? { ...old, marks: old.marks.map(tr.mapping, tr.doc) } : old;
          },
        },
        props: {
          decorations: (state) => key.getState(state)!.marks,
          // At the top of a page, Backspace would only delete the space between the pages. So it starts at the end of the page before.
          handleKeyDown: (view, e) => {
            const { empty, head } = view.state.selection;
            if (e.key !== 'Backspace' || !empty) return false;
            const gap = [...view.dom.querySelectorAll('span.gap')].find((el) => view.posAtDOM(el, 0) === head);
            if (gap) getSelection()!.collapse(gap.parentNode, [...gap.parentNode!.childNodes].indexOf(gap));
            return false;
          },
        },
        view: (view) => {
          let frame = 0;
          let heights = '';
          /** How big everything was when the pages were last made. */
          let last = '';
          /** How long that took. In a long document it isn't done for every letter. */
          let took = 0;
          let typing = false;
          let pause = 0;
          const size = () => {
            const box = sheetBox(view);
            return box ? `${box.offsetWidth} ${box.offsetHeight} ${view.dom.offsetHeight}` : '';
          };
          const lay = () => {
            frame = 0;
            clearTimeout(pause);
            pause = 0;
            // While a word is being put together, as in Japanese, the text must not be touched.
            if (view.isDestroyed || view.composing || !view.dom.isConnected) return;
            const { sheet, marks } = key.getState(view.state)!;
            if (!sheet) return;
            // Only a line that was added or went away can't wait until the next pause. In a very long document even that can.
            const wait = typing && (took > 100 || (took > 12 && size() === last));
            typing = false;
            if (wait) {
              pause = window.setTimeout(later, 400);
              return;
            }
            const began = performance.now();
            const box = sheetBox(view);
            const pages = atOneSize(box, sheet, () => {
              box.classList.add('whole');
              squeeze(view);
              const all = paginate(measure(view, sheet), sheet.height - sheet.top - sheet.bottom);
              box.classList.remove('whole');
              return all;
            });

            const next = draw(view, pages);
            const say = (all: Decoration[]) => JSON.stringify(all.map((m) => [m.from, m.to, m.spec.key]).sort());
            if (say(next) !== say(marks.find()))
              view.dispatch(
                view.state.tr.setMeta(key, { sheet, marks: DecorationSet.create(view.state.doc, next) }).setMeta('addToHistory', false),
              );
            // A picture can hold up what comes after it, until the space before that is large enough. Then it takes another look.
            for (let i = 0; fill(view, sheet, pages) && i < 4 && view.dom.querySelector('.fig.beside'); i++);
            last = size();
            took = performance.now() - began;
            const high = pages.map((page) => heightOf(page, sheet));
            if (JSON.stringify(high) === heights) return;
            heights = JSON.stringify(high);
            onPages(high);
          };
          const soon = (typed: boolean) => {
            typing = typed && (typing || !frame);
            frame ||= requestAnimationFrame(lay);
          };
          const later = () => soon(false);
          // The title above the text can grow, and fonts and pictures that arrive late change heights too.
          const resized = new ResizeObserver(() => !pause && size() !== last && later());
          resized.observe(view.dom);
          view.dom.addEventListener('compositionend', later);
          document.fonts.addEventListener('loadingdone', later);
          return {
            update: (_, before) => {
              const { sheet } = key.getState(view.state)!;
              if (sheet && before.doc.eq(view.state.doc) && key.getState(before)!.sheet === sheet) return;
              const box = sheetBox(view);
              if (box) resized.observe(box);
              soon(key.getState(before)!.sheet === sheet);
            },
            destroy: () => {
              resized.disconnect();
              view.dom.removeEventListener('compositionend', later);
              document.fonts.removeEventListener('loadingdone', later);
              cancelAnimationFrame(frame);
              clearTimeout(pause);
            },
          };
        },
      }),
    ];
  },
});
