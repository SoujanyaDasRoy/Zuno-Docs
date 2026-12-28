import { readAll } from './disk.ts';
import { endFor, endOf, kindOf, viewType, type Asset } from './files.ts';
import { library } from './library.ts';
import { nameOf, parentOf } from './places.ts';
import type { Doc, Folder, Piece } from './types.ts';
import type { Version } from './versions.ts';

/** Everything in one ZIP file, so people can always leave with their work. */

type Shot = Pick<Asset, 'name' | 'file' | 'added'> & { address: string };

/** A name that every computer accepts for a file. Windows keeps a few names, such as "aux", for itself. */
export const fileName = (name: string) => {
  const plain = [...name.replace(/[\\/:*?"<>|\p{Cc}]/gu, '-')].slice(0, 80).join('').replace(/^\.+|[. ]+$/g, '').trim();
  return plain.replace(/^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i, '$1_') || 'Untitled';
};

/** Gives a file to the browser, which puts it with your other downloads. */
export function hand(file: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Opens a file in a tab of its own. What can't be shown there safely, or at all, is downloaded. */
export function openFile({ name, file }: Pick<Asset, 'name' | 'file'>) {
  const type = viewType({ name, file });
  if (!type) return hand(file, name);
  const link = document.createElement('a');
  // The address stays for as long as Zuno is open: the other tab needs it when someone loads it again.
  link.href = URL.createObjectURL(file.slice(0, file.size, type));
  link.target = '_blank';
  link.rel = 'noopener';
  link.click();
}

/** Gives every document, old version and file its place in the ZIP file, and points the links between them at those places. */
export function pack(from: { docs: Doc[]; folders: Folder[]; files: Shot[]; versions: Version[] }, toMarkdown: (doc: Doc) => string) {
  const taken = new Set(['pictures', 'files', 'templates', 'old versions', 'recycle bin', 'zuno.json']);
  const free = (path: string, end = '') => {
    let name = path + end;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${path} (${n})${end}`;
    taken.add(name.toLowerCase());
    return name;
  };

  const places = new Map<string, string>();
  const placeOf = (id: string | null): string => {
    const folder = from.folders.find((f) => f.id === id);
    if (!folder) return '';
    if (!places.has(folder.id)) places.set(folder.id, `${free(placeOf(folder.parent) + fileName(folder.name))}/`);
    return places.get(folder.id)!;
  };

  const docs = new Map(from.docs.map((d) => [d.id, d]));
  const paths = new Map<string, string>();
  /** The pages inside a document are in a folder with its name, beside it. */
  const under = (doc: Doc): string => {
    const at = `#/pages/${doc.id}`;
    if (!paths.has(at)) paths.set(at, `${free(homeOf(doc) + fileName(nameOf(doc)))}/`);
    return paths.get(at)!;
  };
  const homeOf = (doc: Doc): string => {
    const parent = parentOf(doc, docs);
    return doc.binned ? 'Recycle Bin/' : doc.template ? 'Templates/' : parent ? under(parent) : placeOf(doc.folder);
  };
  for (const doc of from.docs) paths.set(`#/doc/${doc.id}`, free(homeOf(doc) + fileName(nameOf(doc)), '.md'));
  for (const { address, name, file } of from.files) {
    const end = endOf(name) || endFor(file.type);
    const stem = fileName(name.replace(/\.\w{1,5}$/, '') || 'File');
    paths.set(address, free(`${kindOf({ name, file }) === 'picture' ? 'pictures' : 'files'}/${stem}`, end ? `.${end}` : ''));
  }

  const link = (path: string) =>
    path
      .split('/')
      .map((part) => encodeURIComponent(part).replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29')))
      .join('/');
  const text = (doc: Doc, name: string, at: number) => {
    const here = name.split('/').slice(0, -1);
    const body = toMarkdown(doc).replace(/\]\(([^\s)]+)/g, (all, address) => {
      const path = paths.get(address)?.split('/');
      if (!path) return all;
      let same = 0;
      while (same < here.length && same < path.length - 1 && here[same] === path[same]) same++;
      return `](${'../'.repeat(here.length - same)}${link(path.slice(same).join('/'))}`;
    });
    return { name, text: body, at };
  };
  const old = from.versions.flatMap(({ doc: id, title, body, at, name }) => {
    const doc = docs.get(id);
    if (!doc) return [];
    const time = new Date(at);
    const when = `${time.toLocaleDateString('sv')} ${time.toLocaleTimeString('sv').slice(0, 5).replace(':', '.')}`;
    const place = `Old versions/${paths.get(`#/doc/${id}`)!.slice(0, -3)}/${when}${name ? ` ${fileName(name)}` : ''}`;
    return [text({ ...doc, title, body }, free(place, '.md'), at)];
  });
  return {
    docs: [...from.docs.map((doc) => text(doc, paths.get(`#/doc/${doc.id}`)!, doc.edited)), ...old],
    files: from.files.map(({ address, file, added }) => ({ name: paths.get(address)!, file, at: added })),
  };
}

const sources = (piece: Piece): string[] =>
  piece.type === 'figure' || piece.type === 'file' ? [String(piece.attrs?.src)] : (piece.content ?? []).flatMap(sources);

/** All files you added, and the picture in the example document, which is part of Zuno itself. */
async function shelf(docs: Doc[]) {
  const shots: Shot[] = [...library().files.values()].map((f) => ({ ...f, address: `picture:${f.id}` }));
  for (const address of new Set(docs.flatMap((d) => sources(d.body)).filter((a) => a.startsWith('./')))) {
    const answer = await fetch(address).catch(() => undefined);
    if (answer?.ok) shots.push({ address, name: address.split('/').at(-1)!, file: await answer.blob(), added: Date.now() });
  }
  return shots;
}
const rows = ({ docs, files }: ReturnType<typeof pack>) => [
  ...docs.map(({ name, text, at }) => ({ name, data: text, at })),
  ...files.map(({ name, file, at }) => ({ name, data: file, at })),
];

/** Whether `takeOne` makes a ZIP file of it. */
export const holdsFiles = (doc: Doc) => sources(doc.body).some((a) => a.startsWith('./') || library().files.has(a.replace('picture:', '')));

/** One document as Markdown. If there are files in it, they come along in one ZIP file. */
export async function takeOne(doc: Doc, toMarkdown: (doc: Doc) => string): Promise<{ file: Blob; end: 'md' | 'zip' }> {
  const used = new Set(sources(doc.body));
  const files = (await shelf([doc])).filter(({ address }) => used.has(address));
  if (!files.length) return { file: new Blob([toMarkdown(doc)], { type: 'text/markdown' }), end: 'md' };
  const alone = { ...doc, folder: null, parent: undefined, template: undefined, binned: undefined };
  return { file: await zip(rows(pack({ docs: [alone], folders: [], files, versions: [] }, toMarkdown))), end: 'zip' };
}

/** Documents and their old versions as Markdown, the files, and zuno.json with all that Markdown can't hold: tags, facts, comments, colours. */
export async function takeOut(toMarkdown: (doc: Doc) => string): Promise<Blob> {
  const { docs, folders, tags, people, space, list, files } = library();
  const all = [...docs.values()];
  const versions = await readAll<Version>('versions');
  const packed = pack({ docs: all, folders, files: await shelf(all), versions }, toMarkdown);
  // The files in the same order, so each one's facts say where it is in the ZIP file.
  const noted = [...files.values()].map(({ file, ...note }, i) => ({ ...note, at: packed.files[i].name, type: file.type }));
  return zip([
    ...rows(packed),
    { name: 'zuno.json', data: JSON.stringify({ space, people, list, folders, tags, files: noted, docs: all, versions }, null, 1), at: Date.now() },
  ]);
}

// ---------- the ZIP file itself ----------

const sums = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
/** CRC-32: a number that changes when even one byte does. Unpacking checks it. */
function checksum(bytes: Uint8Array) {
  let sum = -1;
  for (let i = 0; i < bytes.length; i++) sum = sums[(sum ^ bytes[i]) & 255] ^ (sum >>> 8);
  return ~sum >>> 0;
}

type Field = [bytes: 2 | 4, ...numbers: number[]];
function record(...fields: Field[]) {
  const numbers = fields.flatMap(([bytes, ...all]) => all.map((n) => [bytes, n]));
  const view = new DataView(new ArrayBuffer(numbers.reduce((size, [bytes]) => size + bytes, 0)));
  let at = 0;
  for (const [bytes, n] of numbers) {
    if (bytes === 2) view.setUint16(at, n, true);
    else view.setUint32(at, n, true);
    at += bytes;
  }
  return view;
}

/**
 * Packs files into one ZIP file. It doesn't squeeze them: pictures already are, and text is small.
 * ponytail: this kind of ZIP holds at most 4 GB and 65,535 files. Past that it stops with an error; ZIP64 has room for more.
 */
export async function zip(files: { name: string; data: Blob | string; at: number }[]): Promise<Blob> {
  const parts: BlobPart[] = [];
  const list: BlobPart[] = [];
  let size = 0;
  let listed = 0;
  for (const { name, data, at } of files) {
    const title = new TextEncoder().encode(name);
    const file = new Blob([data]);
    const sum = checksum(new Uint8Array(await file.arrayBuffer()));
    const t = new Date(at);
    const clock = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1);
    const day = (Math.max(0, t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
    // ZIP version 2.0, names in UTF-8, not squeezed, when it changed, the checksum, its size twice, how long the name is
    const facts: Field[] = [[2, 20, 0x0800, 0, clock, day], [4, sum, file.size, file.size], [2, title.length, 0]];
    const head = record([4, 0x04034b50], ...facts);
    const row = record([4, 0x02014b50], [2, 20], ...facts, [2, 0, 0, 0], [4, 0, size]);
    parts.push(head, title, file);
    list.push(row, title);
    size += head.byteLength + title.length + file.size;
    listed += row.byteLength + title.length;
  }
  if (size + listed > 0xffffffff || files.length > 0xffff) throw new Error('Too much for one ZIP file');
  const end = record([4, 0x06054b50], [2, 0, 0, files.length, files.length], [4, listed, size], [2, 0]);
  return new Blob([...parts, ...list, end], { type: 'application/zip' });
}
