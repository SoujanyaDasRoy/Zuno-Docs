import { useSyncExternalStore } from 'react';
import { erase, listVersions, readAll, readOne, readVersions, under, wipe, write, writeDoc } from './disk.ts';
import { without } from './facts.ts';
import type { Asset } from './files.ts';
import { branch } from './folders.ts';
import { thingAt, type Thing } from './links.ts';
import { tidy, type List, type Section } from './list.ts';
import { merge } from './merge.ts';
import { initialsOf, me, others, type Person } from './people.ts';
import { folderOf, isLive, nameOf, rename, together } from './places.ts';
import { sample, sampleVersions, untouched } from './sample.ts';
import { hues, type Doc, type Folder, type Hue, type Paper, type Piece, type Tag } from './types.ts';
import { nothingIn, QUIET, thin, versionOf, type Version } from './versions.ts';
import { date, DAY, KEPT_DAYS } from './when.ts';

/** Everything in the workspace, in memory. The rest of the app reads it from here and changes it only through this file. */
export type Library = {
  state: 'opening' | 'open' | 'blocked';
  docs: ReadonlyMap<string, Doc>;
  folders: Folder[];
  tags: Tag[];
  /** Pictures and all other files you added, with what you noted about them. */
  files: ReadonlyMap<string, Asset>;
  /** You, and the made-up people of the sample workspace. */
  people: Record<string, Person>;
  /** The workspace's name, the colour of its sign, and the paper of new documents if you chose any. */
  space: { name: string; hue: Hue; paper?: Paper };
  /** What your sidebar shows. */
  list: List;
  /** Documents with changes that could not be saved, and "shelves" if that goes for folders, tags or files. Zuno keeps trying. */
  stuck: ReadonlySet<string>;
  /** Set when two tabs changed one document at once and both versions were kept. */
  split?: { from: string; copy: string };
};

/** Your name, the workspace's sign and your sidebar are small, so they sit beside the database, in the browser's simplest storage. */
const recall = (name: string) => {
  try {
    return JSON.parse(localStorage.getItem(`zuno.${name}`)!);
  } catch {
    return null;
  }
};
const remember = (name: string, value: unknown) => {
  try {
    localStorage.setItem(`zuno.${name}`, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. The change still works until the page closes.
  }
};
const yours = (): Pick<Library, 'people' | 'space' | 'list'> => ({
  people: { ...others, [me]: recall('you') ?? { name: 'Asha Rao', initials: 'AR', hue: 'green' } },
  space: recall('space') ?? { name: 'Riverside Library', hue: 'lime' },
  list: tidy(recall('list')),
});

let now: Library = { state: 'opening', docs: new Map(), folders: [], tags: [], files: new Map(), stuck: new Set(), ...yours() };
const watchers = new Set<() => void>();
/** Calls `w` after every change, until you call what it gives back. Components use useLibrary instead. */
export const watch = (w: () => void) => (watchers.add(w), () => watchers.delete(w));
const set = (change: Partial<Library>) => {
  now = { ...now, ...change };
  watchers.forEach((w) => w());
};

export const useLibrary = <T>(pick: (library: Library) => T): T => useSyncExternalStore(watch, () => pick(now));
export const library = () => now;

/** Works without a secure address too, which crypto.randomUUID doesn't. Self-hosted copies may not have one. */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join('');

// ---------- opening, and staying in step with other tabs ----------

let tabs: BroadcastChannel | undefined;

const byAge = (a: { made: number }, b: { made: number }) => a.made - b.made;
const shelves = async () => {
  const [folders, tags, files, notes] = await Promise.all([
    readAll<Folder>('folders'),
    readAll<Tag>('tags'),
    readAll<Asset>('pictures'),
    readAll<Note>('notes'),
  ]);
  const noted = new Map(notes.map((n) => [n.id, n]));
  return { folders: folders.sort(byAge), tags: tags.sort(byAge), files: new Map(files.map((f) => [f.id, { ...f, ...noted.get(f.id) }])) };
};

/** Another tab changed the folders, tags or files. If this tab is still saving some of its own, it looks again afterwards. */
let lookLater = false;
async function lookAtShelves() {
  const found = shelving ? undefined : await shelves();
  lookLater = !!shelving;
  if (found && !lookLater) set(found);
}

export async function openLibrary() {
  try {
    let [docs, { folders, tags, files }] = await Promise.all([readAll<Doc>('docs'), shelves()]);
    // Only the very first time. Clearing everything out later doesn't bring the examples back.
    if (!docs.length && !folders.length && !tags.length && !recall('started')) {
      ({ docs, folders, tags } = sample());
      await Promise.all([write('docs', ...docs), write('folders', ...folders), write('tags', ...tags), write('versions', ...sampleVersions())]);
    }
    remember('started', true);
    const expired = ({ binned }: { binned?: number }) => !!binned && binned < Date.now() - KEPT_DAYS * DAY;
    for (const doc of docs) if (!expired(doc)) saved.set(doc.id, doc);
    set({ state: 'open', docs: new Map(saved), folders, tags, files });
    docs.filter(expired).forEach((d) => void removeDoc(d.id));
    [...files.values()].filter(expired).forEach((f) => void eraseFile(f.id));
  } catch (error) {
    console.error(error);
    set({ state: 'blocked' });
    return;
  }

  // Ask the browser not to clear this data when it runs low on space.
  void navigator.storage?.persist?.();

  tabs = new BroadcastChannel('zuno');
  tabs.onmessage = async ({ data }: MessageEvent<{ doc?: string; gone?: true }>) => {
    if (data.gone) {
      drop();
      return location.reload();
    }
    if (!data.doc) return lookAtShelves();
    // While this tab is saving the same document, writeDoc settles who was first. Look again afterwards.
    if (busy.has(data.doc)) missed.add(data.doc);
    else await lookAgain(data.doc);
  };
  addEventListener('storage', (e) => /^zuno\.(you|space|list)$/.test(e.key ?? '') && set(yours()));
  addEventListener('beforeunload', (e) => {
    if (waiting.size || shelving) e.preventDefault();
  });
}

async function lookAgain(id: string) {
  const theirs = await readOne<Doc>('docs', id);
  if (busy.has(id)) return;
  const docs = new Map(now.docs);
  if (theirs) {
    saved.set(id, theirs);
    docs.set(id, theirs);
  } else docs.delete(id);
  set({ docs });
}

// ---------- saving ----------

const waiting = new Set<string>();
const busy = new Set<string>();
const missed = new Set<string>();
/** Each document as the database last had it, to work out who changed what. */
const saved = new Map<string, Doc>();
/** The newest text of documents being typed in. Read only when a save starts, so typing in a long document stays quick. */
const typing = new Map<string, () => Piece>();

const put = (doc: Doc) => (now.docs as Map<string, Doc>).set(doc.id, doc);

/** Changes a document and saves it. */
export function save(id: string, change: Partial<Doc>) {
  const doc = now.docs.get(id);
  if (!doc) return;
  put({ ...doc, ...change });
  set({ docs: new Map(now.docs) });
  keep(id);
}

/** The same, for changes to what the document says. */
export function edit(id: string, change: Partial<Doc>) {
  keepOld(now.docs.get(id));
  save(id, { ...change, edited: Date.now(), by: me });
}

let tellLater: ReturnType<typeof setTimeout> | undefined;
/** Someone is typing. Saves straight away, but lets the rest of the app catch up in a pause. */
export function typed(id: string, read: () => Piece) {
  typing.set(id, read);
  keep(id);
  clearTimeout(tellLater);
  tellLater = setTimeout(() => {
    settle(id);
    set({ docs: new Map(now.docs) });
  }, 500);
}

/** Takes in the newest typed text. Call it before the editor goes away. */
export function settle(id: string) {
  const read = typing.get(id);
  const doc = now.docs.get(id);
  if (!read || !doc) return;
  typing.delete(id);
  keepOld(doc);
  put({ ...doc, body: read(), edited: Date.now(), by: me });
}

function stick(id: string, yes: boolean) {
  if (now.stuck.has(id) === yes) return;
  const stuck = new Set(now.stuck);
  if (yes) stuck.add(id);
  else stuck.delete(id);
  set({ stuck });
}

function keep(id: string) {
  waiting.add(id);
  if (!busy.has(id)) void saveWaiting(id);
}

/** One save at a time for each document, always the newest version, until nothing is waiting. */
async function saveWaiting(id: string) {
  busy.add(id);
  while (waiting.has(id)) {
    waiting.delete(id);
    settle(id);
    const doc = now.docs.get(id);
    if (!doc) break;
    const mine = { ...doc, rev: doc.rev + 1 };
    try {
      const theirs = await writeDoc(mine);
      // Someone deleted it for good in the meantime.
      if (!now.docs.has(id)) break;
      if (theirs) join(id, theirs);
      else {
        saved.set(id, mine);
        put({ ...now.docs.get(id)!, rev: mine.rev });
        tabs?.postMessage({ doc: id });
      }
      stick(id, false);
    } catch (error) {
      console.error(error);
      waiting.add(id);
      stick(id, true);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  busy.delete(id);
  if (missed.delete(id)) void lookAgain(id);
}

/** Another tab saved this document first. Join the two versions if that is safe. If not, theirs stays and ours becomes a document of its own. */
function join(id: string, theirs: Doc) {
  settle(id);
  const ours = now.docs.get(id)!;
  const both = merge(saved.get(id) ?? theirs, ours, theirs);
  saved.set(id, theirs);
  put(both ?? theirs);
  if (both) {
    waiting.add(id);
    set({ docs: new Map(now.docs) });
  } else {
    waiting.delete(id);
    const copy = createDoc({ ...ours, ...rename(ours, `${nameOf(ours)} (second version)`) });
    set({ split: { from: id, copy: copy.id } });
  }
}

// ---------- documents ----------

export function createDoc(from: Partial<Doc> = {}): Doc {
  const time = Date.now();
  const doc: Doc = {
    title: '',
    folder: null,
    tags: [],
    star: false,
    body: { type: 'doc', content: [{ type: 'paragraph' }] },
    comments: [],
    view: 'canvas',
    // A copy keeps the paper of the document it comes from, even if nobody chose any for that one.
    paper: from.id ? undefined : now.space.paper,
    ...from,
    created: time,
    edited: time,
    opened: time,
    author: me,
    by: me,
    id: newId(),
    rev: 0,
  };
  put(doc);
  set({ docs: new Map(now.docs) });
  keep(doc.id);
  return doc;
}

export { nameOf };
/** A copy uses the same pictures and files. What is noted or replaced in one leaves the other as it is. */
export const duplicate = (doc: Doc) => createDoc({ ...doc, ...rename(doc, `${nameOf(doc)} (copy)`), star: false, comments: [] });
/** A document of its own, made from an old version of another one. */
export function copyVersion(doc: Doc, { title, body, paper, heads, at }: Version) {
  const was = { ...doc, title, body, paper, heads };
  return createDoc({ ...was, ...rename(was, `${nameOf(was)} (${date(at)})`), star: false, comments: [], binned: undefined });
}

/** Moves a document into a folder, to the top of the workspace, or inside another document. It is only ever in one place. */
export const place = (id: string, { folder = null, parent }: Pick<Partial<Doc>, 'folder' | 'parent'>) =>
  save(id, { folder: parent ? null : folder, parent });

/** To the Recycle Bin, with the pages inside. What is already there keeps its date, so its thirty days never start again. */
export function bin(id: string) {
  const doc = now.docs.get(id);
  const binned = Date.now();
  if (doc && !doc.binned) together(doc, now.docs).forEach((d) => save(d.id, { binned }));
}

/** Back out of it, with the pages that went along. */
export function restore(id: string) {
  const doc = now.docs.get(id);
  if (!doc) return;
  const back = together(doc, now.docs);
  // The document it was a page inside of is still in there, so it goes where that one was.
  if (now.docs.get(doc.parent ?? '')?.binned) place(id, { folder: folderOf(doc, now)?.id });
  back.forEach((d) => save(d.id, { binned: undefined }));
}

/** Gone for good, with its old versions and the pages that went to the Recycle Bin with it. Only for documents that are in there. */
export const eraseDoc = (id: string) =>
  now.docs.has(id) && Promise.all(together(now.docs.get(id)!, now.docs).map((d) => removeDoc(d.id)));

async function removeDoc(id: string) {
  // Out of memory first, so a save that is still under way can't bring it back.
  waiting.delete(id);
  typing.delete(id);
  const docs = new Map(now.docs);
  docs.delete(id);
  set({ docs });
  await shelve(() => Promise.all([erase('docs', id), erase('versions', under(id))]));
  tabs?.postMessage({ doc: id });
}

export function emptyBin() {
  for (const doc of now.docs.values()) if (doc.binned) void removeDoc(doc.id);
  for (const file of now.files.values()) if (file.binned) void eraseFile(file.id);
}

// ---------- old versions ----------

const looks = ({ title, body, paper, heads }: Version) => JSON.stringify([title, body, paper, heads]);

/** Nobody changed it for ten minutes, and now someone does. First keep it as it was. */
function keepOld(doc?: Doc) {
  if (doc && Date.now() - doc.edited >= QUIET && !nothingIn(doc)) keepVersion(versionOf(doc)).catch(console.error);
}

/** Keeps a version, unless nothing changed since the one before, and lets go of old ones. versions.ts says which. */
async function keepVersion(version: Version) {
  const all = await listVersions(version.doc);
  const last = all.length && (await readOne<Version>('versions', all.at(-1)!.id));
  if (last && looks(last) === looks(version)) return;
  await write('versions', version);
  await erase('versions', ...thin([...all, version]));
}

/** The old versions of a document, the newest first. */
export async function versionsOf(id: string): Promise<Version[]> {
  await erase('versions', ...thin(await listVersions(id)));
  return (await readVersions(id)).reverse();
}

/** Gives a version a name, so it always stays, or takes the name away. The document as it is now can have one too. */
export const nameVersion = (version: Version, name: string) => write('versions', { ...version, name: name || undefined });

/** Puts an old version back. The document as it is now becomes one of its versions first. If that fails, nothing changes. Gives back a way to undo it. */
export async function putVersionBack({ doc: id, title, body, paper, heads }: Version) {
  settle(id);
  const doc = now.docs.get(id);
  if (!doc) return;
  const was = versionOf(doc);
  await keepVersion(was);
  edit(id, { title, body, paper, heads });
  const { edited } = now.docs.get(id)!;
  // If someone has written in it by then, what they wrote becomes a version too.
  return () =>
    void (now.docs.get(id)?.edited === edited ? edit(id, { title: was.title, body: was.body, paper: was.paper, heads: was.heads }) : putVersionBack(was));
}

/** How much room all old versions take. */
export async function weighVersions() {
  const all = await readAll<Version>('versions');
  return { bytes: all.length && new Blob([JSON.stringify(all)]).size, count: all.length, named: all.filter((v) => v.name).length };
}

/** Deletes every old version without a name, to make room. */
export async function clearVersions() {
  for (const { id } of now.docs.values()) await erase('versions', ...(await listVersions(id)).filter((v) => !v.name).map((v) => v.id));
}

// ---------- files ----------

/** What you note about a file. It is saved apart from the file, which never changes. */
type Note = Omit<Asset, 'file'>;

/** Keeps a file on this device. It is apart from documents, so taking it out of one never deletes it. */
export async function addFile(file: Blob, name: string): Promise<Asset> {
  const id = newId();
  shelving++;
  try {
    await write('pictures', { id, name, file, added: Date.now(), by: me, changed: file instanceof File ? file.lastModified : undefined });
  } finally {
    shelving--;
  }
  // The copy Zuno keeps. The one that was picked goes when someone changes the file on this computer.
  const kept = (await readOne<Asset>('pictures', id))!;
  set({ files: new Map(now.files).set(id, kept) });
  tabs?.postMessage({});
  return kept;
}

export function changeFile(id: string, change: Partial<Omit<Note, 'id'>>) {
  const file = now.files.get(id);
  if (!file) return;
  set({ files: new Map(now.files).set(id, { ...file, ...change }) });
  void shelve(async () => {
    const newest = now.files.get(id);
    if (!newest) return;
    const { file: _, ...note } = newest;
    await write('notes', note);
  });
}

/** Takes a choice nobody uses off the list for a fact. */
export function forgetChoice(name: string, choice: string) {
  for (const doc of now.docs.values()) {
    const facts = without(doc, name, choice);
    if (facts) save(doc.id, { facts });
  }
  for (const file of now.files.values()) {
    const facts = without(file, name, choice);
    if (facts) changeFile(file.id, { facts });
  }
}

export const binFile = (id: string) => changeFile(id, { binned: Date.now() });
export const restoreFile = (id: string) => changeFile(id, { binned: undefined });

/** Gone for good. Only for files already in the Recycle Bin. */
export async function eraseFile(id: string) {
  const files = new Map(now.files);
  files.delete(id);
  set({ files });
  await shelve(() => Promise.all([erase('pictures', id), erase('notes', id)]));
}

// ---------- folders and tags ----------

let shelving = 0;
/** Saves a change to the folders or tags, trying again until it works. */
async function shelve(job: () => Promise<unknown>) {
  shelving++;
  for (;;) {
    try {
      await job();
      stick('shelves', false);
      break;
    } catch (error) {
      console.error(error);
      stick('shelves', true);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  shelving--;
  tabs?.postMessage({});
  if (lookLater) void lookAtShelves();
}

export function createFolder(name: string, parent: string | null = null): Folder {
  const above = now.folders.find((f) => f.id === parent);
  const folder: Folder = {
    id: newId(),
    name,
    parent,
    hue: above?.hue ?? hues[now.folders.filter((f) => !f.parent).length % hues.length],
    made: Date.now(),
  };
  putAway('folders', [folder]);
  return folder;
}

/** Renames, recolours or moves a folder. It can't go inside itself: then neither place would show it any more. */
export function changeFolder(id: string, change: Partial<Pick<Folder, 'name' | 'hue' | 'parent'>>) {
  const folder = now.folders.find((f) => f.id === id);
  if (folder && !(change.parent && branch(now.folders, id).has(change.parent))) putAway('folders', [{ ...folder, ...change }]);
}

/** Adds folders or tags, or changes the ones that are there, and saves them. */
function putAway<S extends 'folders' | 'tags'>(shelf: S, changed: Library[S]) {
  const ids = new Set(changed.map((c) => c.id));
  set({ [shelf]: [...now[shelf].filter((x) => !ids.has(x.id)), ...changed].sort(byAge) });
  void shelve(() => write(shelf, ...now[shelf].filter((x) => ids.has(x.id))));
}

/** Removes a folder but nothing in it: its documents and folders move up one level. */
export async function removeFolder(folder: Folder) {
  for (const { id, folder: home, template } of now.docs.values()) {
    if (home === folder.id) save(id, { folder: folder.parent });
    if (template?.into === folder.id) save(id, { template: { ...template, into: folder.parent } });
  }
  putAway('folders', now.folders.filter((f) => f.parent === folder.id).map((f) => ({ ...f, parent: folder.parent })));
  set({ folders: now.folders.filter((f) => f.id !== folder.id) });
  await shelve(() => erase('folders', folder.id));
}

export function createTag(name: string): Tag {
  const known = now.tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (known) return known;
  const tag: Tag = { id: newId(), name, hue: hues[(now.tags.length + 3) % hues.length], made: Date.now() };
  putAway('tags', [tag]);
  return tag;
}

export function changeTag(id: string, change: Partial<Pick<Tag, 'name' | 'hue'>>) {
  const tag = now.tags.find((t) => t.id === id);
  if (tag) putAway('tags', [{ ...tag, ...change }]);
}

/** Takes a tag off its documents and removes it. The documents stay. */
export async function removeTag(tag: Tag) {
  for (const doc of now.docs.values()) if (doc.tags.includes(tag.id)) save(doc.id, { tags: doc.tags.filter((t) => t !== tag.id) });
  set({ tags: now.tags.filter((t) => t.id !== tag.id) });
  await shelve(() => erase('tags', tag.id));
}

// ---------- your name, the workspace's sign, and your sidebar ----------

export function changeYou(change: Partial<Person>) {
  const you = { ...now.people[me], ...change };
  you.initials = initialsOf(you.name);
  set({ people: { ...now.people, [me]: you } });
  remember('you', you);
}

export function changeSpace(change: Partial<Library['space']>) {
  set({ space: { ...now.space, ...change } });
  remember('space', now.space);
}

export function changeList(change: Partial<List>) {
  set({ list: { ...now.list, ...change } });
  remember('list', now.list);
}

/** What a section of yours shows. It leaves out what was deleted, but keeps its place in case it comes back. */
export const inside = (section: Section, { docs, folders, tags }: Pick<Library, 'docs' | 'folders' | 'tags'> = now) =>
  section.holds.flatMap((address): (Thing & { address: string; name: string; hue: Hue })[] => {
    const thing = thingAt(address);
    if (!thing) return [];
    const { kind, id } = thing;
    if (kind !== 'doc') return (kind === 'folder' ? folders : tags).filter((x) => x.id === id).map(({ name, hue }) => ({ address, kind, id, name, hue }));
    const doc = docs.get(id);
    return doc && isLive(doc) ? [{ address, kind, id, name: nameOf(doc), hue: folderOf(doc, { docs, folders })?.hue ?? 'grey' }] : [];
  });

// ---------- clearing out ----------

/**
 * Puts the examples you haven't written in into the Recycle Bin, and takes away their folders and tags if nothing else uses them.
 * Gives back a way to undo it.
 */
export function clearExamples() {
  const { folders, tags } = now;
  const docs = untouched(now.docs.values());
  docs.forEach((d) => bin(d.id));
  const left = [...now.docs.values()].filter((d) => !d.binned);
  const first = sample();
  // The inner folders first, so one that held only empty folders goes too.
  for (const { id, name } of first.folders.reverse()) {
    const folder = now.folders.find((f) => f.id === id && f.name === name);
    if (folder && !left.some((d) => (d.template?.into ?? d.folder) === id) && !now.folders.some((f) => f.parent === id)) void removeFolder(folder);
  }
  for (const { id, name } of first.tags) {
    const tag = now.tags.find((t) => t.id === id && t.name === name);
    if (tag && !left.some((d) => d.tags.includes(id))) void removeTag(tag);
  }
  return () => {
    const missing = <T extends { id: string }>(was: T[], is: T[]) => was.filter((x) => !is.some((y) => y.id === x.id));
    putAway('folders', missing(folders, now.folders));
    putAway('tags', missing(tags, now.tags));
    for (const { id, folder, tags } of docs) save(id, { binned: undefined, folder, tags });
  };
}

/** Forgets what is still waiting to be saved. Only for when everything goes. */
function drop() {
  waiting.clear();
  typing.clear();
  set({ docs: new Map(), folders: [], tags: [], files: new Map() });
}

/** Deletes everything Zuno keeps in this browser. Load the page again afterwards: it opens as an empty workspace. */
export async function eraseAll() {
  drop();
  await shelve(wipe);
  for (const key of Object.keys(localStorage)) if (key.startsWith('zuno.')) localStorage.removeItem(key);
  remember('started', true);
  remember('you', { name: 'You', initials: 'Y', hue: 'green' });
  remember('space', { name: 'My workspace', hue: 'lime' });
  tabs?.postMessage({ gone: true });
}

// ---------- keeping both versions ----------

/** The tab has moved to its own version, so nothing needs redirecting any more. */
export const movedOn = () => set({ split: undefined });
