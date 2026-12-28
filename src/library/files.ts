import { holdsAll, sayFact, type Asked } from './facts.ts';
import { isLive } from './places.ts';
import { cut, near, since, wordsIn, type Cut, type Span } from './search.ts';
import type { Doc, Fact, Piece } from './types.ts';

/** Files: what they are, and where they are used. library.ts keeps them. */

export type FileKind = 'picture' | 'sound' | 'video' | 'pdf' | 'word' | 'sheet' | 'other';

/** A picture or any other file you added. Only its name and the facts below it can be changed; the file itself never is. */
export type Asset = {
  id: string;
  name: string;
  file: Blob;
  added: number;
  /** Who added it. Files from before Zuno kept this don't say. */
  by?: string;
  /** When the file itself was last changed, as it said when it came. */
  changed?: number;
  about?: string;
  /** Keywords */
  words?: string[];
  /** Copyright */
  rights?: string;
  licence?: string;
  facts?: Fact[];
  /** When it went to the Recycle Bin. */
  binned?: number;
};

const endings: [FileKind, string][] = [
  ['picture', 'png jpg jpeg gif webp avif svg bmp ico heic heif tif tiff'],
  ['sound', 'mp3 m4a wav ogg oga opus flac aac wma'],
  ['video', 'mp4 mov webm mkv avi m4v ogv wmv'],
  ['pdf', 'pdf'],
  ['word', 'docx doc docm odt rtf pages dotx dotm'],
  ['sheet', 'xlsx xls xlsm ods csv tsv numbers'],
];
const byEnding = new Map(endings.flatMap(([kind, all]) => all.split(' ').map((end) => [end, kind])));

/** "png", from "Window corner.PNG" */
export const endOf = (name: string) => /[^.]\.(\w{1,5})$/.exec(name)?.[1].toLowerCase() ?? '';

/** The ending for a file that has only a type: "jpg" for "image/jpeg" */
export const endFor = (type: string) => ({ 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' }[type] ?? type.split('/')[1]?.replace(/^x-/, '') ?? '');

export function kindOf({ name, file }: Pick<Asset, 'name' | 'file'>): FileKind {
  const [main] = file.type.split('/');
  return main === 'image' ? 'picture' : main === 'audio' ? 'sound' : main === 'video' ? 'video' : (byEnding.get(endOf(name)) ?? 'other');
}

const kinds = { picture: 'Picture', sound: 'Sound', video: 'Video', pdf: 'PDF', word: 'Word file', sheet: 'Spreadsheet' };
/** "Picture", "Spreadsheet", or for a kind Zuno doesn't know, its ending: "ZIP" */
export const sayKind = (file: Pick<Asset, 'name' | 'file'>) => {
  const kind = kindOf(file);
  return kind === 'other' ? endOf(file.name).toUpperCase() || 'File' : kinds[kind];
};

/** The same with the ending where that adds something: "Picture, PNG" */
export function describe(file: Pick<Asset, 'name' | 'file'>) {
  const end = endOf(file.name).toUpperCase();
  return end && !['pdf', 'other'].includes(kindOf(file)) ? `${sayKind(file)}, ${end}` : sayKind(file);
}

/** How Zuno reads a file to make a document from it. */
export type Reading = 'word' | 'web' | 'markdown' | 'text';
const reading: Record<string, Reading> = {
  ...{ docx: 'word', docm: 'word', dotx: 'word', dotm: 'word', html: 'web', htm: 'web', xhtml: 'web', md: 'markdown', txt: 'text' },
  ...{ 'text/html': 'web', 'text/markdown': 'markdown', 'text/plain': 'text' },
};
/** Nothing if Zuno can't make a document from it. */
export const opensAs = ({ name, file }: Pick<Asset, 'name' | 'file'>): Reading | undefined => reading[endOf(name)] ?? reading[file.type.split(';')[0]];

/** What others may do with a file: the name the whole world has for it, and what that means. */
export const licences: Record<string, string> = {
  'All rights reserved': 'Only with my permission',
  'CC BY 4.0': 'Anyone may use it, with my name',
  'CC BY-NC 4.0': 'With my name, and not to earn money',
  'CC0 1.0': 'Anyone may use it for anything',
};

const plain: Record<string, string> = { pdf: 'application/pdf', txt: 'text/plain', md: 'text/plain', markdown: 'text/plain' };
/**
 * What a file opens as in a tab of its own, or nothing if it can only be downloaded.
 * A web page or a drawing opened from here could run code that reads your documents. Nothing on this list can.
 */
export function viewType({ name, file }: Pick<Asset, 'name' | 'file'>) {
  const type = file.type.split(';')[0] || (plain[endOf(name)] ?? '');
  if (/^text\/(plain|markdown)$/.test(type)) return 'text/plain;charset=utf-8';
  return /^(application\/pdf|(audio|video)\/.+|image\/(png|jpeg|gif|webp|avif|bmp))$/.test(type) ? type : undefined;
}

/** Whether a photo says that the camera was held another way. Browsers then turn it upright, but Word doesn't. */
export async function leans(photo: Blob) {
  const view = new DataView(await photo.slice(0, 1 << 17).arrayBuffer());
  const two = (at: number, little = false) => (at + 2 > view.byteLength ? 0 : view.getUint16(at, little));
  if (two(0) !== 0xffd8) return false;
  // A JPEG file starts with notes, each with its kind and its length. Cameras write theirs in the one that begins with "Exif".
  for (let at = 2; two(at) >> 8 === 0xff && two(at) !== 0xffda; at += 2 + two(at + 2)) {
    const start = at + 10;
    if (two(at) !== 0xffe1 || two(at + 4) !== 0x4578 || start + 8 > view.byteLength) continue;
    const little = two(start) === 0x4949;
    const list = start + view.getUint32(start + 4, little);
    for (let row = list + 2; row < list + 2 + 12 * two(list, little); row += 12) if (two(row, little) === 0x112) return two(row + 8, little) > 1;
  }
  return false;
}

/** A new name for a file. It keeps its ending, which says what can open it. */
export const renamed = (name: string, old: string) =>
  endOf(old) && endOf(name) !== endOf(old) ? `${name}.${/\w+$/.exec(old)![0]}` : name;

/** The file a picture or a card in a document shows, unless that is on another website. */
export const fileIn = (piece: Piece) => {
  const src = piece.type === 'figure' || piece.type === 'file' ? String(piece.attrs?.src) : '';
  return src.startsWith('picture:') ? src.slice(8) : undefined;
};

const seen = new WeakMap<Piece, Map<string, string>>();
/** The files a document shows, each with the heading it stands under. */
function placesIn(body: Piece) {
  const known = seen.get(body);
  if (known) return known;
  const found = new Map<string, string>();
  let under = '';
  const walk = (piece: Piece) => {
    if (piece.type === 'heading') under = (piece.content ?? []).map((c) => c.text ?? '').join('');
    const id = fileIn(piece);
    if (id && !found.has(id)) found.set(id, under);
    piece.content?.forEach(walk);
  };
  walk(body);
  seen.set(body, found);
  return found;
}
/** The files a document shows, and the one it was made from. */
export const filesIn = ({ body, from }: Pick<Doc, 'body' | 'from'>) => new Set([...placesIn(body).keys(), ...(from ? [from] : [])]);

/** The documents and templates that use a file, the newest first, each with the heading nearest above it. */
export const usedIn = (id: string, docs: ReadonlyMap<string, Doc>) =>
  [...docs.values()]
    .filter((d) => !d.binned && filesIn(d).has(id))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || b.edited - a.edited)
    .map((doc) => ({ doc, under: placesIn(doc.body).get(id) ?? 'Made from this file' }));

/** How many documents and templates use each file. */
export function timesUsed(docs: ReadonlyMap<string, Doc>) {
  const times = new Map<string, number>();
  for (const doc of docs.values()) if (!doc.binned) for (const id of filesIn(doc)) times.set(id, (times.get(id) ?? 0) + 1);
  return times;
}

/** How a text file starts, to show on its page: a list of numbers, notes, code. Nothing if it isn't text that people can read. */
export async function startOf(file: Blob, most = 4000) {
  try {
    // Left open at the end, because the last letter can be cut in half.
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.slice(0, most).arrayBuffer(), { stream: true });
    return /^\{\\rtf|[\0-\x08\x0e-\x1f]/.test(text) ? undefined : text.trim() || undefined;
  } catch {
    return undefined;
  }
}

/** `used` is a document that shows the file, or "none" for files that nothing shows. */
export type FileFilter = { kind?: FileKind; added?: Span; word?: string; licence?: string; used?: string; facts?: Asked };
/** A test for files that fit every part of a filter. */
export function sift({ kind, added, word, licence, used, facts = {} }: FileFilter, docs: ReadonlyMap<string, Doc>, now = Date.now()) {
  const live = [...docs.values()].filter((d) => !d.binned && (used === 'none' || d.id === used));
  const shown = new Set(live.flatMap((d) => [...filesIn(d)]));
  return (file: Asset) =>
    (!kind || kindOf(file) === kind) &&
    since(file.added, added, now) &&
    (!word || !!file.words?.includes(word)) &&
    (!licence || file.licence === licence) &&
    (!used || shown.has(file.id) === (used !== 'none')) &&
    holdsAll(file, facts, now);
}

/** A document's text with something added at the end, and an empty line after it to write on. */
export function atEnd(body: Piece, ...pieces: Piece[]): Piece {
  const lines = body.content ?? [];
  const last = lines.at(-1);
  const kept = last?.type === 'paragraph' && !last.content?.length ? lines.slice(0, -1) : lines;
  return { ...body, content: [...kept, ...pieces, { type: 'paragraph' }] };
}

export type FoundFile = { file: Asset; name: Cut; line: Cut };
/** Files that have every word in their name, their kind or what you noted about them. The ones with it in their name come first. */
export function findFiles(files: Asset[], query: string): FoundFile[] {
  const wanted = wordsIn(query);
  const phrase = wanted.join(' ');
  const hits: (FoundFile & { rank: number })[] = [];
  for (const file of files) {
    if (file.binned) continue;
    const { name, about = '', words = [], rights = '', licence = '', facts = [] } = file;
    const lines = [about, ...words.map((w) => `Keyword: ${w}`), rights, licence && (licences[licence] ?? licence), ...facts.map((f) => `${f.name}: ${sayFact(f)}`)];
    const all = [name, sayKind(file), ...lines].join('\n').toLowerCase();
    if (!wanted.every((w) => all.includes(w))) continue;
    const has = (text: string, word: string) => !!word && text.toLowerCase().includes(word);
    const word = [name, ...lines].some((l) => has(l, phrase)) ? phrase : (wanted[0] ?? '');
    const line = has(name, word) ? '' : (lines.find((l) => has(l, word)) ?? '');
    hits.push({ file, name: cut(name, word), line: near(cut(line, word)), rank: Number(has(name, word)) });
  }
  return hits.sort((a, b) => b.rank - a.rank || b.file.added - a.file.added);
}
