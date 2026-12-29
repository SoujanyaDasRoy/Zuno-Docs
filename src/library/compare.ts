import { fileIn } from './files.ts';
import type { Comment, Piece } from './types.ts';
import { wordsOf, type Version } from './versions.ts';

/**
 * Compares two versions of a document: one text, with what came and what went.
 * Only words count, and pictures, files and ticks. Another font or a wider picture is not a change here.
 */

type Way = 'in' | 'out';
export type Change = {
  /** Its number, counted from the top. Every piece of the text that belongs to it carries the same one. */
  n: number;
  /** What happened, where no words show it: "Picture added" */
  say?: string;
  /** The new words, and the ones that went, with a word or two around them. `whose` looks for these. */
  added: string[];
  removed: string[];
};

/** Things without words of their own. A caption belongs to its picture. */
const boxes: Record<string, string> = {
  figure: 'Picture',
  file: 'File',
  equation: 'Equation',
  pageBreak: 'Page break',
  contents: 'Table of contents',
  horizontalRule: 'Line',
};
const isLine = (piece: Piece) => ['paragraph', 'heading', 'codeBlock'].includes(piece.type);
const inLine = (piece: Piece) => ['text', 'docLink', 'formula', 'hardBreak'].includes(piece.type);

const keys = new WeakMap<Piece, string>();
/** What a piece says, written out. Two pieces with the same key differ in looks at most. */
function keyOf(piece: Piece): string {
  if (piece.text !== undefined) return piece.text;
  const known = keys.get(piece);
  if (known !== undefined) return known;
  const { type, attrs = {}, content = [] } = piece;
  const inside = content.map(keyOf);
  const key = isLine(piece)
    ? `¶${inside.join('')}`
    : inLine(piece) || boxes[type]
      ? `<${type} ${fileIn(piece) ?? attrs.id ?? attrs.tex ?? attrs.src ?? ''}>${inside.join('')}`
      : `${type}${attrs.checked ? '✓' : ''}[${inside.join('\n')}]`;
  keys.set(piece, key);
  return key;
}

/**
 * The best row of pairs from two lists, in the same order in both. `worth` says how well two things go together, 0 if they don't.
 * ponytail: tries every pair. Past `most` of them it gives up, and everything shows as taken out and put in again. Myers' method would go further.
 */
function pairs<T>(a: T[], b: T[], worth: (a: T, b: T) => number, most: number): [number, number][] {
  const found: [number, number][] = [];
  if (a.length * b.length > most) return found;
  const wide = b.length + 1;
  const best = new Uint32Array((a.length + 1) * wide);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      const at = i * wide + j;
      const w = worth(a[i], b[j]);
      best[at] = Math.max(best[at + wide], best[at + 1], w && w + best[at + wide + 1]);
    }
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    const at = i * wide + j;
    const w = worth(a[i], b[j]);
    if (w && best[at] === w + best[at + wide + 1]) found.push([i++, j++]);
    else if (best[at + wide] >= best[at + 1]) i++;
    else j++;
  }
  return found;
}

/** The same for things that have to be equal. Most of a text is, so it takes off what is equal at both ends first. */
function equals<T>(a: T[], b: T[], key: (x: T) => string, weight: (key: string) => number): [number, number][] {
  const least = Math.min(a.length, b.length);
  let start = 0;
  while (start < least && key(a[start]) === key(b[start])) start++;
  let end = 0;
  while (end < least - start && key(a[a.length - 1 - end]) === key(b[b.length - 1 - end])) end++;
  const middle = (all: T[]) => all.slice(start, all.length - end).map(key);
  return [
    ...Array.from({ length: start }, (_, i): [number, number] => [i, i]),
    ...pairs(middle(a), middle(b), (x, y) => (x === y ? weight(x) : 0), 16e6).map(([i, j]): [number, number] => [i + start, j + start]),
    ...Array.from({ length: end }, (_, i): [number, number] => [a.length - end + i, b.length - end + i]),
  ];
}

const marked = (piece: Piece, way: Way, near?: string[]): Piece => ({
  ...piece,
  marks: [{ type: 'change', attrs: { way, near } }, ...(piece.marks ?? [])],
});

/** Marks everything in a block as new, or as gone. */
function whole(piece: Piece, way: Way): Piece {
  if (boxes[piece.type]) return { ...piece, attrs: { ...piece.attrs, change: { way, near: [keyOf(piece)] } } };
  if (isLine(piece)) return { ...piece, content: piece.content?.map((c, i) => marked(c, way, i ? undefined : [keyOf(piece)])) };
  return { ...piece, content: piece.content?.map((c) => whole(c, way)) };
}

const columns = (table: Piece) => (table.content?.[0]?.content ?? []).reduce((n, cell) => n + Number(cell.attrs?.colspan ?? 1), 0);
const spans = (row: Piece) => (row.content ?? []).map((cell) => `${cell.attrs?.colspan ?? 1}/${cell.attrs?.rowspan ?? 1}`).join();
const sort = ({ type }: Piece) => (type === 'heading' || type === 'codeBlock' ? 'paragraph' : type === 'orderedList' ? 'bulletList' : type);

/** How much two blocks have in common, up to 1000. Enough means that one was made into the other. */
function alike(a: Piece, b: Piece): number {
  if (sort(a) !== sort(b)) return 0;
  if (boxes[a.type]) return fileIn(a) && fileIn(a) === fileIn(b) ? 900 : 0;
  if (a.type === 'table' ? columns(a) !== columns(b) : a.type === 'tableRow' && spans(a) !== spans(b)) return 0;
  const [x, y] = [wordsOf(a), wordsOf(b)];
  const sum = (words: typeof x) => [...words.values()].reduce((s, n) => s + n, 0);
  const both = [...x].reduce((s, [word, n]) => s + Math.min(n, y.get(word) ?? 0), 0);
  const part = Math.round((1000 * both) / (sum(x) + sum(y) || 1)) * 2;
  return a.type === 'table' ? 400 + part / 2 : part > 350 ? part : 0;
}

/** Two lists of blocks as one: what stayed, what came and what went. */
function blocks(a: Piece[] = [], b: Piece[] = []): Piece[] {
  const out: Piece[] = [];
  let [i, j] = [0, 0];
  const same = equals(a, b, keyOf, (key) => (key === '¶' ? 1 : 1000));
  for (const [m, n] of [...same, [a.length, b.length]]) {
    // Between two blocks that stayed: which of the old ones became which of the new ones?
    const [was, is] = [a.slice(i, m), b.slice(j, n)];
    let [x, y] = [0, 0];
    for (const [k, l] of [...pairs(was, is, alike, 1e6), [was.length, is.length]]) {
      out.push(...was.slice(x, k).map((p) => whole(p, 'out')), ...is.slice(y, l).map((p) => whole(p, 'in')));
      if (k < was.length) out.push(joined(was[k], is[l]));
      [x, y] = [k + 1, l + 1];
    }
    if (m < a.length) out.push(b[n]);
    [i, j] = [m + 1, n + 1];
  }
  return out;
}

function joined(a: Piece, b: Piece): Piece {
  if (isLine(b) || boxes[b.type]) return { ...b, content: words(a.content, b.content) };
  if (b.type === 'tableRow') return { ...b, content: b.content!.map((cell, i) => ({ ...cell, content: blocks(a.content![i].content, cell.content) })) };
  const both = { ...b, content: blocks(a.content, b.content) };
  if (!!a.attrs?.checked === !!b.attrs?.checked) return both;
  const start = keyOf(b).split('\n')[0];
  return { ...both, attrs: { ...b.attrs, change: { way: 'in', say: b.attrs?.checked ? 'Ticked' : 'Unticked', near: [start] } } };
}

type Word = { text: string; piece: Piece };
/** Knows where words end in every language, also where nobody writes spaces. */
const cutter = new Intl.Segmenter(undefined, { granularity: 'word' });
const split = (line: Piece[]): Word[] =>
  line.flatMap((piece) =>
    piece.text === undefined
      ? [{ text: keyOf(piece), piece }]
      : [...cutter.segment(piece.text)].map(({ segment }) => ({ text: segment, piece: { ...piece, text: segment } })),
  );
const blank = (word: Word) => !word.text.trim();
const say = (all: Word[]) => all.map((w) => w.text).join('');

/** The spaces that only one of two versions has. They carry no mark, because nobody has to see them. */
const spaces = new WeakMap<Piece, Way>();

/** Two lines as one. */
function words(a: Piece[] = [], b: Piece[] = []): Piece[] {
  const [was, is] = [split(a), split(b)];
  /** By turns a stretch that stayed and a stretch that changed. */
  const runs: { same: Word[]; out: Word[]; in: Word[] }[] = [];
  let [i, j] = [0, 0];
  for (const [m, n] of [...equals(was, is, (w) => w.text, (text) => (text.trim() ? 10 : 1)), [was.length, is.length]]) {
    if (m > i || n > j) runs.push({ same: [], out: was.slice(i, m), in: is.slice(j, n) });
    if (m < was.length) {
      if (!runs.at(-1)?.same.length) runs.push({ same: [], out: [], in: [] });
      runs.at(-1)!.same.push(is[n]);
    }
    [i, j] = [m + 1, n + 1];
  }
  // Two changes with only a space between them are one.
  for (let k = runs.length - 2; k > 0; k--) {
    const [before, { same }, after] = runs.slice(k - 1, k + 2);
    if (same.length && same.every(blank))
      runs.splice(k - 1, 3, { same: [], out: [...before.out, ...same, ...after.out], in: [...before.in, ...same, ...after.in] });
  }
  return runs.flatMap(({ same, ...run }, k) => {
    if (same.length) return glue(same);
    const left = say(runs[k - 1]?.same.slice(-2) ?? []);
    const right = say(runs[k + 1]?.same.slice(0, 2) ?? []);
    return (['out', 'in'] as const).flatMap((way) => {
      // A space at the start is not marked, so the sign stands right before the first word.
      const first = run[way].findIndex((w) => !blank(w));
      const space = glue(first < 0 ? run[way] : run[way].slice(0, first));
      space.forEach((piece) => spaces.set(piece, way));
      if (first < 0) return space;
      const text = say(run[way]);
      const [head, ...rest] = glue(run[way].slice(first));
      return [...space, marked(head, way, [left + text + right, left + text, text + right]), ...rest.map((p) => marked(p, way))];
    });
  });
}

/** Puts words with the same looks back together. */
function glue(all: Word[]): Piece[] {
  const out: Piece[] = [];
  for (const { piece } of all) {
    const last = out.at(-1);
    if (last?.text !== undefined && piece.text !== undefined && JSON.stringify(last.marks) === JSON.stringify(piece.marks)) last.text += piece.text;
    else out.push({ ...piece });
  }
  return out;
}

/** A version as one text, with its title as the first line. Headings in the text start at level 2, so it is easy to tell apart. */
export const withTitle = ({ title, body }: Pick<Version, 'title' | 'body'>): Piece => ({
  ...body,
  content: [{ type: 'heading', attrs: { level: 1 }, content: title ? [{ type: 'text', text: title }] : [] }, ...(body.content ?? [])],
});

type Note = { way: Way; near?: string[]; say?: string };
const noteOf = (piece: Piece) => (piece.marks?.find((m) => m.type === 'change')?.attrs ?? piece.attrs?.change) as Note | undefined;

export function compare(before: Piece, after: Piece): { body: Piece; changes: Change[] } {
  const changes: Change[] = [];
  /** The change before this piece is still going on. */
  let open = false;
  const number = (piece: Piece): Piece => {
    const note = noteOf(piece);
    if (note) {
      if (!open || note.say) changes.push({ n: changes.length + 1, added: [], removed: [] });
      open = !note.say;
      const change = changes.at(-1)!;
      const text = note.say ?? (boxes[piece.type] && `${boxes[piece.type]} ${note.way === 'in' ? 'added' : 'removed'}`);
      change.say ??= text;
      change[note.way === 'in' ? 'added' : 'removed'].push(...(note.near ?? []));
      const own = { way: note.way, n: change.n, ...(text && { say: text }) };
      return inLine(piece)
        ? { ...piece, marks: piece.marks!.map((m) => (m.type === 'change' ? { ...m, attrs: own } : m)) }
        : { ...piece, attrs: { ...piece.attrs, change: own }, ...(!boxes[piece.type] && { content: piece.content?.map(number) }) };
    }
    if (inLine(piece)) {
      if (piece.text === undefined || piece.text.trim()) open = false;
      return piece;
    }
    // Words that changed in a line that stayed are a change of their own, apart from the lines around it.
    const stayed = isLine(piece) ? piece.content?.some((c) => !noteOf(c)) : !!boxes[piece.type];
    if (stayed) open = false;
    const next = piece.content ? { ...piece, content: piece.content.map(number) } : piece;
    if (stayed) open = false;
    return next;
  };
  const all = blocks(before.content, after.content);
  const content = all.map((piece) => {
    if (hasNote(piece)) return number(piece);
    // An empty line between two new paragraphs doesn't make two changes of them.
    open &&= keyOf(piece) === '¶';
    return piece;
  });
  return { body: { ...after, content }, changes };
}

const hasNote = (piece: Piece): boolean => !!noteOf(piece) || !!piece.content?.some(hasNote);

/** The version in which a change first shows. `later` are the ones after `old`, the oldest first, up to the one it was compared with. */
export function whose<T extends Pick<Version, 'body'>>(change: Change, old: Pick<Version, 'body'>, later: T[]): T {
  const times = (v: Pick<Version, 'body'>, text: string) => keyOf(v.body).split(text).length;
  const first = (all: string[], more: 1 | -1) =>
    all.map((text) => later.findIndex((v) => (times(v, text) - times(old, text)) * more > 0)).filter((at) => at >= 0);
  const at = Math.min(...(change.added.length ? first(change.added, 1) : first(change.removed, -1)));
  return later[at] ?? later.at(-1)!;
}

// ---------- choosing between two versions ----------

/** What stays of a change: what the first version says ('out'), what the second one says ('in'), or both. */
export type Choice = Way | 'both';

/** What a change starts with. What only one version has stays. Where both have something, and for a tick, the newer version counts. */
export const first = ({ added, removed, say }: Change, newer: Way): Choice =>
  (added.length && removed.length) || say === 'Ticked' || say === 'Unticked' ? newer : 'both';

type Keeps = (note: Note & { n: number }) => boolean;
const numbered = (piece?: Piece) => piece && (noteOf(piece) as (Note & { n: number }) | undefined);
/** Nothing to read or see in it. */
const bare = (piece: Piece): boolean => !inLine(piece) && !boxes[piece.type] && (piece.content ?? []).every(bare);

/** The number of the change that a space belongs to. */
function beside(all: Piece[], i: number) {
  for (const step of [1, -1])
    for (let k = i + step; all[k] && (spaces.has(all[k]) || numbered(all[k])); k += step) {
      const note = numbered(all[k]);
      if (note) return note.n;
    }
  return 0;
}

/** A comparison without the changes that nobody wants to keep. `clean` also takes off the marks of the others. */
function sift(piece: Piece, keeps: Keeps, clean: boolean): Piece | undefined {
  const note = numbered(piece);
  let next = piece;
  if (note && inLine(piece)) {
    if (!keeps(note)) return undefined;
    const { marks, ...rest } = piece;
    const others = marks!.filter((m) => m.type !== 'change');
    if (clean) next = others.length ? { ...rest, marks: others } : rest;
  } else if (note) {
    const { change, ...attrs } = piece.attrs!;
    if (piece.type === 'taskItem') attrs.checked = keeps(note) === !!attrs.checked;
    else if (!keeps(note)) return undefined;
    next = { ...piece, attrs: clean ? attrs : { ...attrs, change } };
  }
  if (!piece.content) return next;

  const content: Piece[] = [];
  piece.content.forEach((child, i, all) => {
    const own = numbered(child);
    // A space goes where the change next to it goes. Without one, only the spaces differ, and that is change 0.
    const space = spaces.get(child);
if (space && !keeps({ way: space, n: beside(all, i) })) return;
    const kept = sift(child, keeps, clean);
    if (!kept) return;
    // Words from both versions don't run into each other.
    const last = numbered(all[i - 1]);
    if (clean && inLine(child) && own?.way === 'in' && last?.way === 'out' && keeps(last)) content.push({ type: 'text', text: ' ' });
    content.push(kept);
  });
  // A line, a row or a list that has nothing left goes too. A cell stays, or the table breaks.
  const cell = piece.type === 'tableCell' || piece.type === 'tableHeader';
  if (piece.type !== 'doc' && !cell && piece.content.some(hasNote) && content.every(bare)) return undefined;
  if (cell && !content.length) content.push({ type: 'paragraph' });
  return { ...next, content: clean ? glue(content.map((c) => ({ text: '', piece: c }))) : content };
}

/** One of the two versions of a comparison, with its own words still marked. */
export const only = (body: Piece, way: Way) => sift(body, (note) => note.way === way, false)!;

/** One text out of a comparison, with for every change what you chose. */
export const settled = (body: Piece, choice: (n: number) => Choice) => sift(body, ({ n, way }) => ['both', way].includes(n ? choice(n) : 'in'), true)!;

/** The comments of two versions together, with every answer. */
export function bothTalks(a: Comment[], b: Comment[]): Comment[] {
  const own = (all: Comment[], { id }: Comment) => all.find((c) => c.id === id);
  return [
    ...a.map((c) => {
      const more = (own(b, c)?.replies ?? []).filter((r) => !c.replies.some((x) => x.by === r.by && x.at === r.at));
      return more.length ? { ...c, replies: [...c.replies, ...more].sort((x, y) => x.at - y.at) } : c;
    }),
    ...b.filter((c) => !own(a, c)),
  ];
}
