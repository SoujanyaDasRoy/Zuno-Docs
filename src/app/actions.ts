import { view } from '../assets/list.ts';
import { stillShown } from '../assets/UsedIn.tsx';
import { read, Refused, slips, tally } from '../editor/open.ts';
import { atEnd, kindOf, opensAs, usedIn, type Asset, type Reading } from '../library/files.ts';
import {
  addFile,
  bin,
  binFile,
  changeFolder,
  createDoc,
  createFolder,
  edit,
  emptyBin,
  eraseDoc,
  eraseFile,
  library,
  nameOf,
  place,
  restore,
  restoreFile,
} from '../library/library.ts';
import { to, type Thing } from '../library/links.ts';
import { keepFiles, keepInside, pieceFor } from '../library/pictures.ts';
import { canGoIn, folderOf, isRightIn, pagesIn, parentOf, together } from '../library/places.ts';
import { fileName, hand, takeOut } from '../library/takeout.ts';
import { count } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import { didntLoad, sayWhy } from '../ui/late.ts';
import { toast, working } from '../ui/Toast.tsx';
import { go, leave } from './route.ts';

/** The things people do from more than one screen. */

export const newDoc = (from: Partial<Doc> = {}, open = go) => open(to.doc(createDoc(from).id));

const folderNamed = (id?: string | null) => library().folders.find((f) => f.id === id)?.name;

/** Where a document can go: into a folder, to the top of the workspace (null), or inside another document. */
export type Spot = { folder: string | null; parent?: undefined } | { parent: string; folder?: undefined };

export function moveDoc(id: string, spot: Spot) {
  const all = library();
  const doc = all.docs.get(id);
  const host = all.docs.get(spot.parent ?? '');
  if (!doc || (host ? parentOf(doc, all.docs) === host || !canGoIn(id, host.id, all.docs) : isRightIn(spot.folder ?? null, doc, all))) return;
  place(id, spot);
  const name = host ? nameOf(host) : folderNamed(spot.folder);
  toast(
    host ? `Moved inside “${name}”` : name ? `Moved to ${name}` : `Moved out of its ${doc.parent ? 'document' : 'folder'}`,
    'Undo',
    () => place(id, doc),
  );
}

export function moveFolder(id: string, parent: string | null) {
  const before = library().folders.find((f) => f.id === id);
  if (!before || before.parent === parent) return;
  changeFolder(id, { parent });
  if (library().folders.find((f) => f.id === id)!.parent !== parent) return toast('A folder can’t go inside itself.');
  const name = folderNamed(parent);
  toast(name ? `Moved into ${name}` : 'Moved out of its folder', 'Undo', () => changeFolder(id, { parent: before.parent }));
}

/** For something dragged onto a folder. */
export const putIn = ({ kind, id }: Thing, folder: string | null) => {
  if (kind === 'folder') moveFolder(id, folder);
  if (kind === 'doc') moveDoc(id, { folder });
};

export function binDoc(doc: Doc) {
  const pages = pagesIn(doc.id, library().docs).filter((d) => !d.binned).length;
  const away = () => {
    leave(to.doc(doc.id), doc.template ? to.templates : to.recents, () => bin(doc.id));
    toast(`“${nameOf(doc)}” is in the Recycle Bin`, 'Undo', () => restore(doc.id));
  };
  if (!pages) return away();
  ask({
    title: `Move “${nameOf(doc)}” to the Recycle Bin?`,
    text: pages === 1 ? 'The page inside goes with it, and comes back with it.' : `The ${pages} pages inside go with it, and come back with it.`,
    button: 'Move to the bin',
    red: true,
    done: away,
  });
}

export function putBack({ id }: Doc) {
  restore(id);
  const all = library();
  const doc = all.docs.get(id);
  if (!doc) return;
  const host = parentOf(doc, all.docs);
  if (doc.template) toast(`“${nameOf(doc)}” is back with your templates`);
  else toast(`“${nameOf(doc)}” is back in ${host ? `“${nameOf(host)}”` : (folderOf(doc, all)?.name ?? 'your documents')}`);
}

export function eraseForGood(doc: Doc) {
  const pages = together(doc, library().docs).length - 1;
  ask({
    title: `Delete “${nameOf(doc)}” for good?`,
    text: pages
      ? `It leaves this browser with the ${pages === 1 ? 'page' : `${pages} pages`} inside, and can’t be brought back.`
      : 'It leaves this browser and can’t be brought back.',
    button: 'Delete for good',
    red: true,
    done: () => leave(to.doc(doc.id), to.bin, () => void eraseDoc(doc.id)),
  });
}

/** Keeps files in Assets, on top of the list, where you can see them. */
export async function addFiles(files: File[]) {
  const { kept, problem } = await keepFiles(files);
  if (kept.length) view.set({ query: '', filter: {}, order: 'new' });
  if (problem) toast(problem);
  else if (kept.length) toast(kept.length === 1 ? `Added “${kept[0].name}”` : `Added ${count(kept.length, 'file')}`);
}

/** Puts a file at the end of a document, or in a new one. */
export async function putFileIn(file: Asset, id = '', title = '') {
  const piece = await pieceFor(file);
  const doc = library().docs.get(id);
  if (!doc) return newDoc({ title, body: atEnd({ type: 'doc' }, piece) });
  edit(id, { body: atEnd(doc.body, piece) });
  toast(`Added at the end of “${nameOf(doc)}”`, 'Open', () => go(to.doc(id)));
}

export function throwFile(file: Asset) {
  // A document made from it keeps all its words without it.
  const places = usedIn(file.id, library().docs).filter(({ doc }) => doc.from !== file.id);
  const away = () => {
    leave(to.asset(file.id), to.assets, () => binFile(file.id));
    toast(`“${file.name}” is in the Recycle Bin`, 'Undo', () => restoreFile(file.id));
  };
  if (!places.length) return away();
  ask({
    title: `Move “${file.name}” to the Recycle Bin?`,
    text: stillShown(places),
    button: 'Move to the bin',
    red: true,
    done: away,
  });
}

export function putFileBack(file: Asset) {
  restoreFile(file.id);
  toast(`“${file.name}” is back in Assets`);
}

export const eraseFileForGood = (file: Asset) =>
  ask({
    title: `Delete “${file.name}” for good?`,
    text: 'It leaves this browser and can’t be brought back.',
    button: 'Delete for good',
    red: true,
    done: () => leave(to.asset(file.id), to.bin, () => void eraseFile(file.id)),
  });

export function emptyTheBin() {
  const { docs, files } = library();
  const [some, others] = [docs, files].map((all) => [...all.values()].filter((x) => x.binned).length);
  const all = [some && count(some, 'document'), others && count(others, 'file')].filter(Boolean).join(' and ');
  ask({
    title: 'Empty the Recycle Bin?',
    text: some + others === 1 ? `The ${some ? 'document' : 'file'} in it is deleted for good. It can’t be brought back.` : `${all} are deleted for good. They can’t be brought back.`,
    button: `Delete ${all}`,
    red: true,
    done: emptyBin,
  });
}

/**
 * Makes a document from a file. Not everything in a Word file or a web page can come along, so the file itself stays in Assets.
 * `kept` is that file if it is there already.
 */
async function openOne(file: Blob, name: string, as: Reading, folder: string | null, kept?: Asset): Promise<Doc> {
  const called = name.replace(/\.[^.]+$/, '');
  const { title, body, pictures, behind } = await read(file, called, as);
  const whole = as === 'word' || as === 'web';
  let original = kept;
  try {
    if (whole) original ??= await addFile(file, name);
    const text = await keepInside(body, pictures, called || title || 'Pasted text');
    const doc = createDoc({ title, body: text, folder, from: original?.id });
    if (whole) slips.set({ ...slips.get(), [doc.id]: { file: original!.id, name, as, at: doc.created, came: tally(text), behind } });
    return doc;
  } catch (error) {
    console.error(error);
    if (original && original !== kept) await eraseFile(original.id);
    throw new Refused('needs more room than this browser has left. Nothing was changed.');
  }
}
/** Why a file didn't open. If Zuno can't tell, the file isn't what it says it is. */
function why(name: string, error: unknown) {
  if (error instanceof Refused) return `${name} ${error.message}`;
  console.error(error);
  return `${name} is damaged. Nothing was changed.`;
}

/** Opens files as documents. The ones Zuno can't read go on cards, in one new document. */
export async function openFiles(files: File[], folder: string | null = null) {
  const done = working(files.length === 1 ? `Opening “${files[0].name}”…` : `Opening ${files.length} files…`);
  const made: Doc[] = [];
  const problems: string[] = [];
  const others: File[] = [];
  for (const file of files) {
    const as = opensAs({ name: file.name, file });
    if (as) await openOne(file, file.name, as, folder).then((doc) => made.push(doc), (error) => problems.push(why(`“${file.name}”`, error)));
    else others.push(file);
  }
  const { kept, problem } = await keepFiles(others);
  if (problem) problems.push(problem);
  if (kept.length) {
    const title = kept.length === 1 ? kept[0].name.replace(/\.[^.]+$/, '') : '';
    made.push(createDoc({ title, body: atEnd({ type: 'doc' }, ...(await Promise.all(kept.map(pieceFor)))), folder }));
  }
  done();
  if (made.length === 1) go(to.doc(made[0].id));
  else if (made.length) go(folder ? to.folder(folder) : to.recents);
  const old = kept.find((file) => kindOf(file) === 'word');
  const more = problems.length - 1;
  if (problems.length) toast(problems[0] + (more ? ` ${count(more, 'other file')} didn’t open either.` : ''));
  else if (old) toast(`Zuno can’t read “${old.name}”, so it is on a card. In Word, save it as a .docx file to write in it here.`);
  else if (made.length > 1) toast(`Opened ${count(files.length, 'file')}`);
}

/** Makes a document from a file in Assets. */
export async function openKept(file: Asset) {
  const done = working(`Opening “${file.name}”…`);
  try {
    go(to.doc((await openOne(file.file, file.name, opensAs(file)!, null, file)).id));
  } catch (error) {
    toast(why(`“${file.name}”`, error));
  }
  done();
}

/** Makes a document from Markdown that someone pasted. */
export async function newFromMarkdown(text: string, folder: string | null) {
  try {
    go(to.doc((await openOne(new Blob([text]), '', 'markdown', folder)).id));
  } catch (error) {
    toast(why('This text', error));
  }
}

/** Everything in one ZIP file. The code that writes Markdown loads only when someone asks for it. */
export async function downloadAll() {
  try {
    const { toMarkdown } = await import('../editor/markdown.ts');
    const day = new Date().toLocaleDateString('sv');
    hand(await takeOut(toMarkdown), `${fileName(library().space.name)} ${day}.zip`);
    toast('Your ZIP file is with your other downloads.');
  } catch (error) {
    console.error(error);
    if (didntLoad(error)) void sayWhy();
    else toast('Zuno couldn’t make the ZIP file. It may be too big for this browser. You can still download documents one by one.');
  }
}

export const newFolder = (parent: string | null = null) =>
  ask({
    title: parent ? 'New folder inside this one' : 'New folder',
    label: 'Folder name',
    check: (name) => !name && 'Give the folder a name first.',
    button: 'Make folder',
    done: (name) => {
      const folder = createFolder(name, parent);
      toast(`Made the folder “${name}”`, 'Open', () => go(to.folder(folder.id)));
    },
  });
