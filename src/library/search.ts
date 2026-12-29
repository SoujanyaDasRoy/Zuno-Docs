import { lastDeed } from './activity.ts';
import { holdsAll, sayFact, type Asked } from './facts.ts';
import { branch } from './folders.ts';
import { folderOf, isLive } from './places.ts';
import { linesOf } from './text.ts';
import type { Doc, Folder, Tag } from './types.ts';
import { DAY } from './when.ts';

/** Text split around the part that matched: before, match, after. */
export type Cut = [string, string, string];
export type Hit = { doc: Doc; title: Cut; line: Cut };

export const cut = (text: string, word: string): Cut => {
  const at = word ? text.toLowerCase().indexOf(word) : -1;
  return at < 0 ? [text, '', ''] : [text.slice(0, at), text.slice(at, at + word.length), text.slice(at + word.length)];
};

/** Starts a long line a little before the match, so the match is visible. */
export const near = ([before, match, after]: Cut): Cut => [
  match && before.length > 40 ? `…${before.slice(before.indexOf(' ', before.length - 32) + 1)}` : before,
  match,
  after,
];

export const wordsIn = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean);

export const activity = (doc: Doc) => lastDeed(doc).at;

type Shelves = { docs: ReadonlyMap<string, Doc>; folders: Folder[] };

/**
 * Finds documents that contain every word, in the title, description, text, facts, tags or folder name. Title matches come first, then the most recent.
 * ponytail: reads every document each time. Fine for hundreds; thousands need an index (planned for 0.2).
 */
export function search({ docs, folders, tags }: Shelves & { tags: Tag[] }, query: string): Hit[] {
  const wanted = wordsIn(query);
  const names = new Map(tags.map((x) => [x.id, x.name]));
  const hits: (Hit & { rank: number })[] = [];
  for (const doc of docs.values()) {
    if (!isLive(doc)) continue;
    const title = doc.title.toLowerCase();
    const facts = (doc.facts ?? []).map((f) => `${f.name}: ${sayFact(f)}`);
    const lines = [...(doc.about ? [doc.about] : []), ...linesOf(doc.body), ...facts];
    const all = [title, ...lines, ...doc.tags.map((t) => names.get(t)), folderOf(doc, { docs, folders })?.name].join('\n').toLowerCase();
    if (!wanted.every((w) => all.includes(w))) continue;
    const phrase = wanted.join(' ');
    const word = title.includes(phrase) || lines.some((l) => l.toLowerCase().includes(phrase)) ? phrase : (wanted[0] ?? '');
    const line = lines.find((l) => word && l.toLowerCase().includes(word)) ?? lines[0] ?? '';
    hits.push({
      doc,
      title: cut(doc.title, word),
      line: near(cut(line, word)),
      rank: title.startsWith(phrase) ? 2 : title.includes(phrase) ? 1 : 0,
    });
  }
  return hits.sort((a, b) => b.rank - a.rank || activity(b.doc) - activity(a.doc));
}

/** Folders, tags or anything else whose name, or other words for it, has every word. Names that start with them come first. */
export function named<T extends { name: string; words?: string }>(things: T[], query: string): { thing: T; name: Cut }[] {
  const wanted = wordsIn(query);
  const phrase = wanted.join(' ');
  return things
    .filter(({ name, words = '' }) => wanted.every((w) => `${name} ${words}`.toLowerCase().includes(w)))
    .map((thing) => ({ thing, name: cut(thing.name, thing.name.toLowerCase().includes(phrase) ? phrase : wanted[0]) }))
    .sort((a, b) => Number(!!a.name[0]) - Number(!!b.name[0]));
}

/** How far back a filter looks, in days. */
const spans = { day: 1, week: 7, month: 31, year: 366 };
export type Span = keyof typeof spans;
export const spanNames: Record<Span, string> = { day: 'last 24 hours', week: 'last 7 days', month: 'last month', year: 'last year' };
export const since = (time: number, span?: Span, now = Date.now()) => !span || time > now - spans[span] * DAY;
export type Filter = { folder?: string; tag?: string; by?: string; edited?: Span; made?: Span; facts?: Asked };

/** A test for documents that fit every part of a filter. A folder counts everything inside it. */
export function fits({ folder, tag, by, edited, made, facts = {} }: Filter, { docs, folders }: Shelves, now = Date.now()) {
  const inside = folder && branch(folders, folder);
  return (doc: Doc) =>
    (!inside || inside.has(folderOf(doc, { docs, folders })?.id ?? '')) &&
    (!tag || doc.tags.includes(tag)) &&
    (!by || doc.by === by) &&
    since(doc.edited, edited, now) &&
    since(doc.created, made, now) &&
    holdsAll(doc, facts, now);
}
