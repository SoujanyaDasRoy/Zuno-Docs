import { linesOf } from './text.ts';
import type { Doc, Heads, Paper, Piece } from './types.ts';
import { DAY } from './when.ts';

/** Old versions of documents. library.ts keeps them, this file knows which ones and for how long. */

/** A document as it was at one moment. */
export type Version = {
  /** The document's id, a slash, and when it was. */
  id: string;
  doc: string;
  at: number;
  by: string;
  /** The name you gave it. Then it always stays. */
  name?: string;
  title: string;
  body: Piece;
  paper?: Paper;
  heads?: Heads;
};

/** A document as it is now, as one of its versions. */
export const versionOf = ({ id, title, body, paper, heads, edited, by }: Doc): Version => ({
  id: `${id}/${edited}`,
  doc: id,
  at: edited,
  by,
  title,
  body,
  paper,
  heads,
});

/** A version is kept once nobody has typed for ten minutes. */
export const QUIET = 10 * 60_000;

const empty = (piece: Piece): boolean => piece.type === 'paragraph' && !piece.content?.length;
/** A new document that nobody has written in yet. */
export const nothingIn = ({ title, body }: Pick<Doc, 'title' | 'body'>) => !title.trim() && (body.content ?? []).every(empty);

const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);
/** Monday, the first day of a week */
const monday = (time: number) => midnight(midnight(time) - ((new Date(time).getDay() + 6) % 7) * DAY + DAY / 2);

/**
 * The versions that can go. All of them stay for two days, then the last one of each day for a month, then the last one of each week.
 * One with a name always stays.
 */
export function thin(versions: Pick<Version, 'id' | 'at' | 'name'>[], now = Date.now()): string[] {
  const taken = new Set<number>();
  return [...versions]
    .sort((a, b) => b.at - a.at)
    .filter(({ at, name }) => {
      if (name || at > now - 2 * DAY) return false;
      const spot = at > now - 31 * DAY ? midnight(at) : -monday(at);
      return taken.has(spot) || !taken.add(spot);
    })
    .map((v) => v.id);
}

const counts = new WeakMap<Piece, Map<string, number>>();
/** Every word of a text, and how often it is there. */
export const wordsOf = (body: Piece) => {
  let known = counts.get(body);
  if (!known) {
    counts.set(body, (known = new Map()));
    for (const line of linesOf(body)) for (const word of line.split(/\s+/)) if (word) known.set(word, (known.get(word) ?? 0) + 1);
  }
  return known;
};
/** How many words are new, and how many are gone. A word that only moved is neither. */
export function moved(older: Piece, newer: Piece) {
  const [was, is] = [wordsOf(older), wordsOf(newer)];
  const extra = (a: typeof was, b: typeof was) => [...a].reduce((sum, [word, n]) => sum + Math.max(0, n - (b.get(word) ?? 0)), 0);
  return { plus: extra(is, was), less: extra(was, is) };
}

export type Row = {
  version: Version;
  /** Whether it is how the document began. */
  first: boolean;
  /** The words that came and went since the one before. */
  moved?: ReturnType<typeof moved>;
};
/** What the version history lists: the document as it is now, then the old versions, the newest first. */
export function rowsOf(now: Version, old: Version[], made: number): Row[] {
  const all = old[0]?.at === now.at ? old : [now, ...old];
  return all.map((version, i) => {
    const before: Version | undefined = all[i + 1];
    const first = i > 0 && !before && midnight(version.at) === midnight(made);
    return { version, first, moved: i && (before || first) ? moved(before?.body ?? { type: 'doc' }, version.body) : undefined };
  });
}
