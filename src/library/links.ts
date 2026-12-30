import { isLive, nameOf } from './places.ts';
import { near, type Cut } from './search.ts';
import type { Doc, Piece } from './types.ts';

/** Every place in the app has an address, so links, the Back button and new tabs all work. */
export const to = {
  recents: '#/',
  inbox: '#/inbox',
  starred: '#/starred',
  folders: '#/folders',
  bin: '#/bin',
  assets: '#/assets',
  templates: '#/templates',
  doc: (id: string) => `#/doc/${id}`,
  /** The old versions of a document. */
  versions: (id: string) => `#/versions/${id}`,
  /** A second version of a document, next to the first one. */
  compare: (id: string) => `#/compare/${id}`,
  /** One picture or other file. */
  asset: (id: string) => `#/asset/${id}`,
  folder: (id: string) => `#/folder/${id}`,
  tag: (id: string) => `#/tag/${id}`,
  /** Without a page: the first one, or on a phone the list of them. */
  settings: (page = '') => `#/settings${page && `/${page}`}`,
  /** Changing what your sidebar shows. */
  sidebar: '#/sidebar',
};

/** The document a link points to, if it points to one. */
export const docIn = (address: string) => /#\/doc\/(\w+)/.exec(address)?.[1];

/** The document that a piece of a line links to. */
const target = ({ type, attrs, marks }: Piece) =>
  type === 'docLink' ? String(attrs?.id) : docIn(String(marks?.find((m) => m.type === 'link')?.attrs?.href ?? ''));

const seen = new WeakMap<Piece, Set<string>>();
/** The documents a text links to. */
export function linksIn(body: Piece): Set<string> {
  let found = seen.get(body);
  if (!found) {
    seen.set(body, (found = new Set()));
    const walk = (piece: Piece) => {
      const id = target(piece);
      if (id) found!.add(id);
      piece.content?.forEach(walk);
    };
    walk(body);
  }
  return found;
}

/** The line in which a text first links to a document, split around the link. */
function lineWith(id: string, body: Piece, docs: ReadonlyMap<string, Doc>): Cut {
  const find = (piece: Piece): Piece[] | undefined => {
    if (piece.content?.some((c) => target(c) === id)) return piece.content;
    for (const c of piece.content ?? []) {
      const found = find(c);
      if (found) return found;
    }
  };
  const line = find(body) ?? [];
  const say = (part: Piece[]) =>
    part.map((c) => c.text ?? (c.type === 'docLink' ? (docs.has(target(c)!) ? nameOf(docs.get(target(c)!)!) : '') : c.type === 'hardBreak' ? ' ' : '')).join('');
  const from = line.findIndex((c) => target(c) === id);
  const rest = line.findIndex((c, i) => i > from && target(c) !== id);
  return [say(line.slice(0, from)), say(line.slice(from, rest < 0 ? undefined : rest)), rest < 0 ? '' : say(line.slice(rest))];
}

/** The documents that link to this one, the newest first, each with the words around the link. */
export const linkedFrom = (doc: Doc, docs: ReadonlyMap<string, Doc>) =>
  [...docs.values()]
    .filter((d) => d.id !== doc.id && isLive(d) && linksIn(d.body).has(doc.id))
    .sort((a, b) => b.edited - a.edited)
    .map((d) => ({ doc: d, line: near(lineWith(doc.id, d.body, docs)) }));

export type Kind = 'doc' | 'folder' | 'tag';
export type Thing = { kind: Kind; id: string };
/** What an address points to: which kind of thing, and which one. */
export const thingAt = (address: string): Thing | undefined => {
  const found = /#\/(doc|folder|tag)\/(\w+)/.exec(address);
  return found ? { kind: found[1] as Kind, id: found[2] } : undefined;
};

/** Documents and folders are links, and browsers can already drag those. This makes anything a place to drop one. */
export const dropThing = (onDrop: (thing: Thing) => void) => ({
  onDragOver: (e: { dataTransfer: DataTransfer; currentTarget: Element; preventDefault(): void }) => {
    if (!e.dataTransfer.types.includes('text/uri-list')) return;
    e.preventDefault();
    e.currentTarget.classList.add('over');
  },
  onDragLeave: (e: { currentTarget: Element }) => e.currentTarget.classList.remove('over'),
  onDrop: (e: { dataTransfer: DataTransfer; currentTarget: Element; preventDefault(): void }) => {
    e.currentTarget.classList.remove('over');
    const thing = thingAt(e.dataTransfer.getData('text/uri-list'));
    if (!thing) return;
    e.preventDefault();
    onDrop(thing);
  },
});
