import { Fragment, type Mark, type Node } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';
import { TableMap } from '@tiptap/pm/tables';
import type { Doc, Piece } from '../library/types.ts';
import { read, rules, toMarkdown } from './markdown.ts';

/**
 * Puts changed Markdown back into its document. Markdown has no sign for a comment, a colour or a joined cell. So the new text is laid
 * beside the old one, and whatever stayed the same comes from the document itself, with everything that was on it.
 */

type Range = [from: number, to: number];

// ---------- which one was which ----------

/** More comparisons than this take too long while someone is writing. */
const MANY = 4_000_000;

/** The longest row of things that are in both, in the same order. Says for each of `now` where it was, or -1. */
function common(was: string[], now: string[]): number[] {
  const at = now.map(() => -1);
  let start = 0;
  let a = was.length;
  let b = now.length;
  while (start < a && start < b && was[start] === now[start]) at[start] = start++;
  while (a > start && b > start && was[a - 1] === now[b - 1]) at[--b] = --a;
  const wide = b - start + 1;
  // ponytail: beyond this only the equal start and end are found. Myers' algorithm would find the rest quicker.
  if ((a - start) * wide > MANY) return at;
  const best = new Uint32Array((a - start + 1) * wide);
  const place = (i: number, j: number) => (i - start) * wide + j - start;
  for (let i = a - 1; i >= start; i--)
    for (let j = b - 1; j >= start; j--)
      best[place(i, j)] = was[i] === now[j] ? 1 + best[place(i + 1, j + 1)] : Math.max(best[place(i + 1, j)], best[place(i, j + 1)]);
  for (let i = start, j = start; i < a && j < b; ) {
    if (was[i] === now[j]) at[j++] = i++;
    else if (best[place(i + 1, j)] >= best[place(i, j + 1)]) i++;
    else j++;
  }
  return at;
}

const cutter = new Intl.Segmenter(undefined, { granularity: 'word' });
const wordsIn = (text: string) => [...cutter.segment(text.toLowerCase())].filter((s) => s.isWordLike).map((s) => s.segment);

/** Something that may have changed: a block, a line, a row. Equal keys mean that nothing did. */
type Thing = { key: string; kind: string; text: string };

/** How much of what two things say is the same, from 0 to 1. */
function alike(a: string[], b: string[]) {
  const left = new Map<string, number>();
  for (const word of a) left.set(word, (left.get(word) ?? 0) + 1);
  let both = 0;
  for (const word of b) {
    const many = left.get(word) ?? 0;
    if (!many) continue;
    both++;
    left.set(word, many - 1);
  }
  return (2 * both) / (a.length + b.length || 1);
}
/** With less than this in common, it is something new. */
const LITTLE = 0.3;

/**
 * Says for each of `now` which one it was, or -1 for a new one: first the equal ones, also where they moved, then the most alike in between.
 * With `inPlace` the others count as the same one too, where as many came as went.
 */
function match(was: Thing[], now: Thing[], inPlace = false): number[] {
  const at = common(was.map((t) => t.key), now.map((t) => t.key));
  const taken = new Set(at);
  const free = new Map<string, number[]>();
  was.forEach(({ key }, i) => {
    if (!taken.has(i)) free.set(key, [...(free.get(key) ?? []), i]);
  });
  now.forEach(({ key }, j) => {
    const i = at[j] < 0 && free.get(key)?.shift();
    if (typeof i === 'number') taken.add((at[j] = i));
  });
  for (let j = 0; j < now.length; j++) {
    if (at[j] >= 0) continue;
    const from = j;
    while (j < now.length && at[j] < 0) j++;
    // What stood here before: after the one before it, and ahead of the one that follows.
    const here = new Set<number>();
    for (let i = from ? at[from - 1] + 1 : 0; i < was.length && !taken.has(i); i++) here.add(i);
    for (let i = (j < now.length ? at[j] : was.length) - 1; i >= 0 && !taken.has(i); i--) here.add(i);
    const old = [...here].sort((a, b) => a - b);
    const many = j - from;
    if (old.length * many > MANY / 100) continue;
    const words = [old.map((i) => wordsIn(was[i].text)), now.slice(from, j).map((t) => wordsIn(t.text))];
    const like = (a: number, b: number) => {
      const much = was[old[a]].kind === now[from + b].kind ? alike(words[0][a], words[1][b]) : 0;
      return much < LITTLE ? 0 : much;
    };
    const best = Array.from({ length: old.length + 1 }, () => new Float64Array(many + 1));
    for (let a = old.length - 1; a >= 0; a--)
      for (let b = many - 1; b >= 0; b--) best[a][b] = Math.max(best[a + 1][b], best[a][b + 1], like(a, b) && like(a, b) + best[a + 1][b + 1]);
    for (let a = 0, b = 0; a < old.length && b < many; ) {
      if (best[a][b] === best[a + 1][b]) a++;
      else if (best[a][b] === best[a][b + 1]) b++;
      else taken.add((at[from + b++] = old[a++]));
    }
    if (inPlace && old.length === many) old.forEach((i, b) => !taken.has(i) && at[from + b] < 0 && taken.add((at[from + b] = i)));
  }
  return at;
}

// ---------- blocks ----------

/** One can become the other, and stay the same thing. */
const kinds: Record<string, string> = {
  heading: 'paragraph',
  orderedList: 'bulletList',
  taskList: 'bulletList',
  taskItem: 'listItem',
  tableHeader: 'tableCell',
};
const kindOf = (node: Node) => kinds[node.type.name] ?? node.type.name;
const list = (node: Node) => [...node.children];

/** What a block says, in words. */
function said(node: Node): string {
  if (node.isText) return node.text!;
  if (node.isLeaf) return node.type.name === 'hardBreak' ? ' ' : ` ${node.type.name} ${Object.values(node.attrs).join(' ')} `;
  const own = node.type.name === 'figure' ? `${node.attrs.src} ${node.attrs.alt} ` : '';
  return own + list(node).map(said).join(node.inlineContent ? '' : ' ');
}
/** What some blocks say together, without the spaces. */
const letters = (blocks: Node[]) => blocks.map(said).join('').replace(/\s+/g, '');
/** Remembers what it found out about a block, which never changes itself. */
const once = (find: (node: Node, kind: string, text: string) => string) => {
  const known = new WeakMap<Node, Thing>();
  return (node: Node): Thing => {
    if (!known.has(node)) {
      const [kind, text] = [kindOf(node), said(node)];
      known.set(node, { key: find(node, kind, text), kind, text });
    }
    return known.get(node)!;
  };
};
const exact = once((node) => JSON.stringify(node.toJSON()));
/** The same words in the same kind of block, whatever they look like. */
const loose = once((_, kind, text) => `${kind} ${text.replace(/\s+/g, ' ').trim()}`);

/** Two lists in a row read back as one. */
function joined(old: Node[]): { node: Node; all: Node[] }[] {
  const out: { node: Node; all: Node[] }[] = [];
  for (const node of old) {
    const last = out.at(-1);
    if (last && node.type === last.node.type && kindOf(node) === 'bulletList') {
      last.node = last.node.copy(last.node.content.append(node.content));
      last.all.push(node);
    } else out.push({ node, all: [node] });
  }
  return out;
}

/** The marks that Markdown has no sign for. */
const LOOKS = ['font', 'weight', 'points', 'ink'];
const unseen = (mark: Mark) => mark.type.name === 'comment' || LOOKS.includes(mark.type.name);

const names = new WeakMap<readonly Mark[], string>();
const seen = (marks: readonly Mark[]) => {
  const name = names.get(marks) ?? JSON.stringify(marks.filter((m) => !unseen(m)));
  names.set(marks, name);
  return name;
};

type Letter = { text: string; marks: readonly Mark[]; node?: Node; added?: true };
/** A paragraph in words, spaces and signs. The key is what Markdown can say about each. */
function bits(block: Node) {
  const letters: Letter[] = [];
  block.forEach((node) => {
    if (node.isText) for (const text of node.text!.split('')) letters.push({ text, marks: node.marks });
    else letters.push({ text: '\uFFFC', marks: node.marks, node });
  });
  return [...cutter.segment(letters.map((l) => l.text).join(''))].map(({ segment, index }) => {
    const part = letters.slice(index, index + segment.length);
    let key = '';
    let last = '';
    for (const { text, marks, node } of part) {
      if (seen(marks) !== last) key += `\0${(last = seen(marks))}\0`;
      key += node ? JSON.stringify([node.type.name, node.attrs]) : text.trim() || ' ';
    }
    return { segment, index, letters: part, key };
  });
}

/** Where the new words are: the ones that weren't there. Those with only spaces between them count as one. */
function fresh(parts: { segment: string; index: number }[], at: number[]): Range[] {
  const lit: Range[] = [];
  let on = false;
  parts.forEach(({ segment, index }, i) => {
    if (!segment.trim()) return;
    const end = index + segment.length;
    if (at[i] >= 0) on = false;
    else if (on) lit.at(-1)![1] = end;
    else on = !!lit.push([index, end]);
  });
  return lit;
}

/** The look of new words: that of the words they replace, or else of the words on both sides. */
function lookFor(gone: Letter[], before?: Letter, after?: Letter) {
  if (gone.length) return gone[0].marks.filter((m) => unseen(m) && gone.every((l) => m.isInSet(l.marks)));
  const marks = (before ?? after)?.marks.filter(unseen) ?? [];
  // At the start or end of a line there is only one side. A comment doesn't grow there.
  return before && after ? marks.filter((m) => m.isInSet(after.marks)) : marks.filter((m) => m.type.spec.inclusive !== false);
}

export function reader(doc: Doc) {
  const text = toMarkdown(doc);
  const old = rules.nodeFromJSON(doc.body);
  /** What the document's own Markdown reads back as. */
  const first = read(text);
  const leaves = (node: Node) => {
    const found: Node[] = [];
    node.descendants((n) => {
      if (n.isTextblock) found.push(n);
      return !n.isTextblock;
    });
    return found;
  };
  const oldLeaves = leaves(old);
  const wasLeaves = leaves(first.doc);
  const homes = match(wasLeaves.map(loose), oldLeaves.map(loose));

  /** The new ranges of words in the paragraphs that changed, and the old paragraphs that found their place. */
  let lit = new Map<Node, Range[]>();
  let used = new Set<Node>();

  function write(block: Node, was: Node, now: Node): [Fragment, Range[]] {
    const [o, w, n] = [block, was, now].map(bits);
    const at = common(w.map((b) => b.key), n.map((b) => b.key));
    const home: number[] = w.map(() => -1);
    common(w.map((b) => b.key), o.map((b) => b.key)).forEach((k, i) => k >= 0 && (home[k] = i));
    const out: Letter[] = [];
    for (let j = 0; j < n.length; ) {
      const from = j;
      if (at[j] >= 0) {
        // As far as nothing changed, the old words come back, with the signs and spaces that Markdown got wrong.
        while (j + 1 < n.length && at[j + 1] === at[j] + 1) j++;
        const places = home.slice(at[from], at[j++] + 1);
        const start = at[from] ? Math.min(...places.filter((i) => i >= 0)) : 0;
        const same = o.slice(start, at[j - 1] < w.length - 1 ? Math.max(...places) + 1 : o.length);
        const words = (all: typeof o) => all.map((b) => b.segment.replace(/[^\p{L}\p{N}\p{M}\uFFFC]+/gu, '')).join('');
        const kept = n.slice(from, j);
        out.push(...(words(same) === words(kept) ? same : kept.map((b, i) => o[places[i]] ?? b)).flatMap((b) => b.letters));
        continue;
      }
      while (j < n.length && at[j] < 0) j++;
      const next = j < n.length ? at[j] : w.length;
      const gone = home.slice(from ? at[from - 1] + 1 : 0, next).flatMap((i) => o[i]?.letters ?? []);
      const look = lookFor(gone, out.at(-1), o[home[next]]?.letters[0]);
      for (const l of n.slice(from, j).flatMap((b) => b.letters))
        out.push({ ...l, marks: l.marks.reduce<readonly Mark[]>((set, m) => m.addToSet(set), look), added: true });
    }
    const words = fresh(out.map(({ text }, index) => ({ segment: text, index })), out.map((l) => (l.added ? -1 : 0)));
    const drawn = out.map(({ text, marks, node }) => (node ?? rules.text(text)).mark(now.type.allowedMarks(marks)));
    return [Fragment.from(drawn), words];
  }

  /** What someone wrote, with everything on it that Markdown couldn't say. */
  function dress(block: Node, was: Node, now: Node): Node {
    if (now.type.name === 'table') return table(block, was, now);
    const type = now.type === was.type ? block.type : now.type;
    const attrs = { ...now.attrs };
    for (const name in attrs)
      if (name in block.attrs && JSON.stringify(was.attrs[name]) === JSON.stringify(now.attrs[name])) attrs[name] = block.attrs[name];
    // Another picture has other parts to leave out.
    if (type.name === 'figure' && was.attrs.src !== now.attrs.src) attrs.crop = null;
    if (!now.inlineContent) {
      const inside = blocks(list(block), list(was), list(now));
      // A new line in a checklist is a check box too.
      const item = type.contentMatch.defaultType!;
      const made = type.create(attrs, kindOf(now) === 'bulletList' ? inside.map((i) => (i.type === item ? i : item.create(null, i.content))) : inside);
      return type.validContent(made.content) ? made : now;
    }
    const [content, words] = write(block, was, now);
    if (!type.validContent(content)) return now;
    used.add(block);
    const made = type.create(attrs, content);
    lit.set(made, words);
    return made;
  }

  function blocks(old: Node[], was: Node[], now: Node[]): Node[] {
    // Each block goes with what it reads back as. Where that isn't clear, everything between two clear ones belongs together.
    const whole = joined(old);
    const home = common(was.map((w) => loose(w).key), whole.map((o) => loose(o.node).key));
    const parts: { from: typeof whole; start: number; end: number }[] = [];
    for (let i = 0, k = 0; i < whole.length || k < was.length; ) {
      const [first, start] = [i, k];
      if (home[i] === k) [i, k] = [i + 1, k + 1];
      else {
        while (i < whole.length && home[i] < 0) i++;
        k = i < whole.length ? home[i] : was.length;
      }
      parts.push({ from: whole.slice(first, i), start, end: k });
    }
    /** Empty lines that Markdown leaves out come back behind the block they followed. */
    const left = (p: number) => {
      const { from = [], start, end } = parts[p] ?? {};
      return start === end ? from.filter((o) => !said(o.node).trim()).flatMap((o) => o.all) : [];
    };
    const partOf = was.map((_, k) => parts.findIndex((p) => k >= p.start && k < p.end));

    const at = match(was.map(exact), now.map(exact));
    const out = at[0] === 0 ? left(0) : [];
    for (let j = 0; j < now.length; ) {
      const k = at[j];
      if (k < 0) {
        out.push(now[j++]);
        continue;
      }
      const { from, start, end } = parts[partOf[k]];
      const all = was.slice(start, end);
      const same = k === start && all.every((w, x) => at[j + x] === k + x && exact(w).key === exact(now[j + x]).key);
      // Only if it says all of it, and nothing that also stands somewhere else.
      if (same && letters(from.map((o) => o.node)) === letters(all)) {
        out.push(...from.flatMap((o) => o.all));
        j += all.length;
      } else {
        const i = match(all.map(loose), from.map((o) => loose(o.node))).indexOf(k - start);
        out.push(i < 0 ? now[j] : dress(from[i].node, was[k], now[j]));
        j++;
      }
      if (at[j - 1] === end - 1) out.push(...left(partOf[k] + 1));
    }
    return out;
  }

  function table(block: Node, old: Node, next: Node): Node {
    const map = TableMap.get(block);
    // A table without a head has an empty one in Markdown.
    const bare = old.childCount === map.height + 1;
    const was = list(old).slice(bare ? 1 : 0);
    const now = list(next).slice(bare && next.childCount > 1 && !said(next.firstChild!).trim() ? 1 : 0);
    if (map.height !== was.length || map.width !== was[0].childCount) return next;
    const rows = match(was.map(exact), now.map(exact), true);
    const columns = (all: Node[]) =>
      list(all[0]).map((_, c): Thing => {
        const text = all.map((row) => said(row.child(c))).join('\n');
        return { key: text, kind: 'column', text };
      });
    const cols = now[0].childCount === map.width ? list(now[0]).map((_, c) => c) : match(columns(was), columns(now));
    // Where the places of each old cell are now. A joined cell has several.
    const places = new Map<number, Range[]>();
    rows.forEach((r, i) =>
      cols.forEach((c, j) => {
        if (r < 0 || c < 0) return;
        const pos = map.map[r * map.width + c];
        places.set(pos, [...(places.get(pos) ?? []), [i, j]]);
      }),
    );
    const empty = ([i, j]: Range) => !said(now[i].child(j)).trim();
    const made = now.map((row) => list(row) as (Node | null)[]);
    for (const [pos, all] of places) {
      const cell = block.nodeAt(pos)!;
      const { left, top } = map.findCell(pos);
      const [i, j] = all[0];
      const [y, x] = all.at(-1)!;
      if (rows[i] !== top || cols[j] !== left) continue;
      // It stays joined if its places are still together and nobody wrote in the ones it covers.
      const whole = all.length === (y - i + 1) * (x - j + 1) && all.slice(1).every(empty);
      if (whole) for (const [r, c] of all) made[r][c] = null;
      const dressed = dress(cell, was[top].child(left), now[i].child(j));
      const widths = cols.slice(j, whole ? x + 1 : j + 1).map((c) => cell.attrs.colwidth?.[c - left] ?? 0);
      const attrs = { rowspan: whole ? y - i + 1 : 1, colspan: widths.length, colwidth: widths.some(Boolean) ? widths : null };
      made[i][j] = dressed.type.create({ ...dressed.attrs, ...attrs }, dressed.content);
    }
    return block.copy(Fragment.from(made.map((cells, i) => now[i].copy(Fragment.from(cells.filter((c) => c !== null))))));
  }

  return {
    text,
    /** The document as the new text says it, and where its new words are. */
    read(source: string): { title: string; body: Piece; lit: Range[] } {
      if (source === text) return { title: doc.title, body: doc.body, lit: [] };
      lit = new Map();
      used = new Set();
      const { title, doc: now } = read(source);
      let made = old.copy(Fragment.from(blocks(list(old), list(first.doc), list(now))));

      // Words that went to another kind of place, such as into a list, take their look along too.
      const added = new Set(leaves(now));
      for (const leaf of leaves(made)) used.add(leaf);
      const lost = new Map<string, number[]>();
      oldLeaves.forEach((leaf, i) => {
        if (used.has(leaf) || homes[i] < 0 || !leaf.content.size) return;
        const key = kindOf(leaf) + JSON.stringify(wasLeaves[homes[i]].content);
        lost.set(key, [...(lost.get(key) ?? []), i]);
      });
      const find = (node: Node): Node => {
        if (!node.isTextblock) return node.isLeaf ? node : node.copy(Fragment.from(list(node).map(find)));
        const i = added.has(node) ? lost.get(kindOf(node) + JSON.stringify(node.content))?.shift() : undefined;
        return i === undefined ? node : dress(oldLeaves[i], wasLeaves[homes[i]], node);
      };
      if (lost.size) made = find(made);

      const words: Range[] = [];
      made.descendants((node, pos) => {
        if (!node.isTextblock) return true;
        const parts = lit.get(node) ?? (added.has(node) && node.content.size ? [[0, node.content.size]] : []);
        for (const [from, to] of parts) words.push([pos + 1 + from, pos + 1 + to]);
        return false;
      });
      return { title: title === first.title ? doc.title : title, body: made.toJSON(), lit: words };
    },
  };
}

/** Puts another text in place of the one in the editor. It touches only what differs, so everything else stays where it is. */
export function swap(state: EditorState, next: Node): Transaction {
  const { doc, tr } = state;
  const start = doc.content.findDiffStart(next.content);
  if (start === null) return tr;
  let { a, b } = doc.content.findDiffEnd(next.content)!;
  // In "aa" and "aaa" the same letters count for both ends.
  const twice = Math.max(0, start - Math.min(a, b));
  tr.replace(start, (a += twice), next.slice(start, (b += twice)));
  return tr.doc.eq(next) ? tr : state.tr.replaceWith(0, doc.content.size, next.content);
}

// ---------- lines ----------

export type Line = { was: number; lit: Range[] };
/** For each line of the new text: which old line it is, if it is still the same, and otherwise which of its words are new. */
export function changes(old: string, text: string): Line[] {
  const [was, now] = [old, text].map((all) => all.split('\n').map((line): Thing => ({ key: line, kind: 'line', text: line })));
  return match(was, now).map((i, j) => {
    const line = now[j].key;
    if (was[i]?.key === line) return { was: i, lit: [] };
    const parts = [...cutter.segment(line)];
    const old = [...cutter.segment(was[i]?.key ?? '')];
    return { was: -1, lit: fresh(parts, common(old.map((s) => s.segment), parts.map((s) => s.segment))) };
  });
}

/** Signs nobody types. They show in which lines of the Markdown something ended up. */
const COMMENT = '\uE005';
const LOOK = '\uE006';
/** For each line of the Markdown: whether something is on it that Markdown has no sign for. */
export function extras(doc: Doc): { comment: boolean; look: boolean }[] {
  const mark = (piece: Piece): Piece => {
    const has = (type: (name: string) => boolean) => piece.marks?.some((m) => type(m.type));
    if (piece.text) return { ...piece, text: piece.text + (has((t) => t === 'comment') ? COMMENT : '') + (has((t) => LOOKS.includes(t)) ? LOOK : '') };
    let content = piece.content?.map(mark);
    const { textAlign, lines, hue, wide, side, crop } = piece.attrs ?? {};
    if (wide || side || crop) return { ...piece, content, attrs: { ...piece.attrs, alt: `${piece.attrs!.alt ?? ''}${LOOK}` } };
    const sign = { type: 'text', text: LOOK };
    if (textAlign || lines) content = content?.flatMap((c, i, all) => (all.slice(i).findLastIndex((d) => d.type !== 'hardBreak') ? [c] : [c, sign]));
    if (hue) content = [{ ...content![0], content: [...(content![0].content ?? []), sign] }, ...content!.slice(1)];
    return { ...piece, content };
  };
  return toMarkdown({ ...doc, body: mark(doc.body) })
    .split('\n')
    .map((line) => ({ comment: line.includes(COMMENT), look: line.includes(LOOK) }));
}
