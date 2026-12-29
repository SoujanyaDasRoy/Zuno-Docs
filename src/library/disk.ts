import type { Doc } from './types.ts';
import type { Version } from './versions.ts';

/** The only file that touches the browser's databases. Each document is its own record, so saving one never risks another. */

/**
 * The second database came later. A new shelf in the first one would have to wait until every tab with an older Zuno is closed.
 * `notes` is what you say about your files. It is apart from them, so a long video isn't written again for every word.
 */
const shelves = { zuno: ['docs', 'folders', 'tags', 'pictures'], 'zuno-more': ['versions', 'notes'] } as const;
type Base = keyof typeof shelves;
type Store = (typeof shelves)[Base][number];

/** The browser closed the database under an open tab: someone cleared this site's data, most likely. library.ts looks what is left. */
let closed = () => {};
export const whenClosed = (look: () => void) => (closed = look);

const opened: Partial<Record<Base, Promise<IDBDatabase>>> = {};
const db = (base: Base) =>
  (opened[base] ??= new Promise((ok, fail) => {
    const ask = indexedDB.open(base, 1);
    ask.onupgradeneeded = () => {
      for (const name of shelves[base]) {
        const store = ask.result.createObjectStore(name, { keyPath: 'id' });
        // To find the versions with a name without reading every old text.
        if (name === 'versions') store.createIndex('name', 'name');
      }
    };
    ask.onsuccess = () => {
      // Open it again for the next save.
      ask.result.onclose = () => {
        delete opened[base];
        closed();
      };
      ok(ask.result);
    };
    ask.onerror = () => fail(ask.error);
  }));
const work = async (store: Store, mode?: IDBTransactionMode, options?: IDBTransactionOptions) =>
  (await db(store === 'versions' || store === 'notes' ? 'zuno-more' : 'zuno')).transaction(store, mode, options);

const answer = <T>(ask: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    ask.onsuccess = () => ok(ask.result);
    ask.onerror = () => fail(ask.error);
  });

const finished = (job: IDBTransaction) =>
  new Promise<void>((ok, fail) => {
    job.oncomplete = () => ok();
    // Anything that goes wrong ends here, and only then does the job know what it was.
    job.onabort = () => fail(job.error);
  });

export const readAll = async <T>(store: Store) => answer<T[]>((await work(store)).objectStore(store).getAll());
export const readOne = async <T>(store: Store, id: string) => answer<T | undefined>((await work(store)).objectStore(store).get(id));

export async function write(store: Store, ...records: object[]) {
  const job = await work(store, 'readwrite', { durability: 'strict' });
  for (const record of records) job.objectStore(store).put(record);
  return finished(job);
}

export async function erase(store: Store, ...ids: (string | IDBKeyRange)[]) {
  const job = await work(store, 'readwrite');
  for (const id of ids) job.objectStore(store).delete(id);
  return finished(job);
}

/** Deletes everything. */
export async function wipe() {
  for (const base of Object.keys(shelves) as Base[]) {
    const job = (await db(base)).transaction(shelves[base], 'readwrite', { durability: 'strict' });
    for (const store of shelves[base]) job.objectStore(store).clear();
    await finished(job);
  }
}

/** All the versions of one document: their ids start with its own. */
export const under = (doc: string) => IDBKeyRange.bound(`${doc}/`, `${doc}/\uffff`);
export const readVersions = async (doc: string) => answer<Version[]>((await work('versions')).objectStore('versions').getAll(under(doc)));
/** The same without their texts, which can be long. */
export async function listVersions(doc: string): Promise<Pick<Version, 'id' | 'at' | 'name'>[]> {
  const versions = (await work('versions')).objectStore('versions');
  const [ids, named] = await Promise.all([answer(versions.getAllKeys(under(doc))), answer(versions.index('name').getAllKeys())]);
  return (ids as string[]).map((id) => ({ id, at: Number(id.slice(doc.length + 1)), name: named.includes(id) ? 'named' : undefined }));
}

/**
 * Saves a document, unless another tab saved it since this tab last looked.
 * In that case nothing is written, and you get the other tab's version back.
 */
export async function writeDoc(doc: Doc): Promise<Doc | undefined> {
  const job = await work('docs', 'readwrite', { durability: 'strict' });
  const docs = job.objectStore('docs');
  let theirs: Doc | undefined;
  const ask: IDBRequest<Doc | undefined> = docs.get(doc.id);
  ask.onsuccess = () => {
    if (ask.result && ask.result.rev >= doc.rev) theirs = ask.result;
    else docs.put(doc);
  };
  await finished(job);
  return theirs;
}
