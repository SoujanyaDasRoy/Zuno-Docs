import type { Mark, Node } from '@tiptap/pm/model';
import type { EditorState } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

/** How words can look: their font, how heavy they are, their size and their colour. And how far apart the lines of a paragraph are. */

type Font = {
  id: string;
  name: string;
  about: string;
  /** Its name in its own script, so people who read that can tell which one it is. */
  sign?: string;
  /** Two letters to show its weights with, where they aren't Aa. */
  letters?: string;
  lang?: string;
  /** Its lightest letters are the normal ones. */
  noLight?: true;
};
/** All of them are free (OFL) and come with Zuno, so a document looks the same on every device. words.css says how each `id` is drawn. */
export const fonts: Font[] = [
  { id: 'geist', name: 'Geist', about: 'The usual' },
  { id: 'serif', name: 'Source Serif 4', about: 'For long reading' },
  { id: 'easy', name: 'Atkinson Hyperlegible', about: 'Easiest to read' },
  { id: 'show', name: 'Funnel Display', about: 'For titles' },
  { id: 'hand', name: 'Caveat', about: 'Handwriting', noLight: true },
  { id: 'mono', name: 'Geist Mono', about: 'Typewriter' },
];
export const rtlFonts: Font[] = [
  { id: 'urdu', name: 'Noto Nastaliq Urdu', about: 'Noto Nastaliq Urdu', sign: 'نستعلیق', letters: 'اب', lang: 'ur', noLight: true },
  { id: 'arab', name: 'Noto Naskh Arabic', about: 'Noto Naskh Arabic', sign: 'نسخ', letters: 'اب', lang: 'ar', noLight: true },
  { id: 'hebr', name: 'Frank Ruhl Libre', about: 'Frank Ruhl Libre', sign: 'עברית', letters: 'אב', lang: 'he' },
];
const all = [...fonts, ...rtlFonts];
export const fontOf = (id: string) => all.find((f) => f.id === id) ?? fonts[0];

export const weights = [
  { id: 'light', name: 'Light' },
  { id: 'normal', name: 'Normal' },
  { id: 'medium', name: 'Medium' },
  { id: 'bold', name: 'Bold' },
];

/** ui.css has a shade of each for both themes, dark or light enough to read. */
export const inks = [
  { id: null, name: 'Normal' },
  { id: 'red', name: 'Red' },
  { id: 'orange', name: 'Orange' },
  { id: 'gold', name: 'Gold' },
  { id: 'green', name: 'Green' },
  { id: 'blue', name: 'Blue' },
  { id: 'violet', name: 'Violet' },
  { id: 'pink', name: 'Pink' },
  { id: 'grey', name: 'Grey' },
];

export const spacings = [
  { id: 'tight', name: 'Tight' },
  { id: null, name: 'Normal' },
  { id: 'wide', name: 'Wide' },
];

/** The size of ordinary text. All other sizes are measured against it, so they keep their proportions in both views and at every text size. */
export const POINTS = 11;
const limit = (n: number) => Math.min(48, Math.max(6, Math.round(n * 2) / 2));
/** A size someone typed, with a comma or a point. Nothing if it isn't a number. */
export function readSize(typed: string) {
  const n = parseFloat(typed.replace(',', '.'));
  return Number.isNaN(n) ? null : limit(n);
}

export type Look = { font: string; weight: string; points: number };
/** What a block looks like by itself, before its words get anything of their own. */
export type Own = (block: Node, pos: number) => Look;
const usual: Look = { font: 'geist', weight: 'normal', points: POINTS };

/** Reads that from the screen, so headings, tables, Urdu and both views need no list of their own here. */
export const ownLook =
  (view: EditorView): Own =>
  (_, pos) => {
    const el = view.nodeDOM(pos);
    if (!(el instanceof HTMLElement) || !el.isConnected) return usual;
    const { fontFamily, fontWeight, fontSize } = getComputedStyle(el);
    const heavy = Number(fontWeight);
    // The first name in the list, such as "Geist Mono Variable".
    const family = /[^"',]+/.exec(fontFamily)?.[0].replace(' Variable', '');
    return {
      font: all.find((f) => f.name === family)?.id ?? usual.font,
      weight: heavy < 400 ? 'light' : heavy < 500 ? 'normal' : heavy < 600 ? 'medium' : 'bold',
      points: Math.round((parseFloat(fontSize) / parseFloat(getComputedStyle(view.dom).fontSize)) * POINTS * 2) / 2,
    };
  };

/** How the words at the cursor look, or the first ones of a selection. */
export function lookAt({ doc, selection, storedMarks }: EditorState, own: Own): Look & { ink: string | null } {
  const { $from, from, to, empty } = selection;
  let block = $from.parent;
  let at = $from.depth ? $from.before() : 0;
  let marks = storedMarks ?? $from.marks();
  let found = empty;
  doc.nodesBetween(from, to, (node, pos) => {
    if (found) return false;
    if (node.isTextblock) [block, at] = [node, pos];
    if (node.isText) [marks, found] = [node.marks, true];
  });
  const has = Object.fromEntries(marks.map((m) => [m.type.name, m.type.name === 'bold' ? 'bold' : m.attrs.value]));
  const { font, weight, points } = block.isTextblock ? own(block, at) : usual;
  return { font: has.font ?? font, weight: has.bold ?? has.weight ?? weight, points: has.points ?? points, ink: has.ink ?? null };
}

/**
 * Gives the selected words a font, a weight, a size or a colour. With nothing selected, the next words you type get it.
 * A size can also be a step from the size the words have now, so a heading stays larger than the text around it.
 * Words that would get what their block has anyway keep nothing of their own, so they go along when the block becomes something else.
 */
export function give(
  state: EditorState,
  kind: 'font' | 'weight' | 'points' | 'ink',
  value: string | number | null | ((now: number) => number),
  own: Own,
) {
  const { doc, schema, selection, tr } = state;
  const { bold, weight, [kind]: type } = schema.marks;
  const old = kind === 'weight' ? [weight, bold] : [type];
  const markFor = (has: readonly Mark[], by: Look) => {
    const to = typeof value === 'function' ? limit(value(type.isInSet(has)?.attrs.value ?? by.points)) : value;
    if (to === null || (kind !== 'ink' && by[kind] === to)) return;
    return to === 'bold' ? bold.create() : type.create({ value: to });
  };
  if (selection.empty) {
    const { $from } = selection;
    const mark = $from.depth ? markFor(state.storedMarks ?? $from.marks(), own($from.parent, $from.before())) : undefined;
    for (const gone of old) tr.removeStoredMark(gone);
    return mark ? tr.addStoredMark(mark) : tr;
  }
  for (const { $from, $to } of selection.ranges)
    doc.nodesBetween($from.pos, $to.pos, (block, pos) => {
      if (!block.isTextblock) return;
      const by = own(block, pos);
      block.forEach((words, at) => {
        const from = Math.max($from.pos, pos + 1 + at);
        const to = Math.min($to.pos, pos + 1 + at + words.nodeSize);
        if (from >= to) return;
        const mark = markFor(words.marks, by);
        for (const gone of old) tr.removeMark(from, to, gone);
        if (mark) tr.addMark(from, to, mark);
      });
    });
  return tr;
}

/** How far apart the lines of the first selected paragraph or heading are. Undefined where that can't be changed, such as in code. */
export function linesAt({ doc, selection }: EditorState) {
  let lines: string | null | undefined;
  doc.nodesBetween(selection.from, selection.to, (block) => {
    if (lines === undefined && 'lines' in block.attrs) lines = block.attrs.lines;
  });
  return lines;
}

/** Moves the lines of the selected paragraphs and headings closer together or further apart. */
export function space({ doc, selection, tr }: EditorState, lines: string | null) {
  for (const { $from, $to } of selection.ranges)
    doc.nodesBetween($from.pos, $to.pos, (block, pos) => {
      if ('lines' in block.attrs) tr.setNodeAttribute(pos, 'lines', lines);
    });
  return tr;
}
