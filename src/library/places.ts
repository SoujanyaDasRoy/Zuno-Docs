import type { Doc, Folder } from './types.ts';

/** Where a document is: in a folder, or as a page inside another document. */

type Docs = ReadonlyMap<string, Doc>;

export const nameOf = (doc: Pick<Doc, 'title' | 'template'>) => (doc.template?.name ?? doc.title).trim() || 'Untitled';
/** What stands above its text. A template can have another name in the lists. */
export const headingOf = (doc: Pick<Doc, 'title'>) => nameOf({ title: doc.title });

/** What changes when a document gets another name. The title in a template's text follows as long as the two are the same. */
export const rename = (doc: Doc, name: string): Partial<Doc> =>
  doc.template ? { template: { ...doc.template, name }, title: doc.title === doc.template.name ? name : doc.title } : { title: name };

/** Lists leave out templates and what is in the Recycle Bin. */
export const isLive = (doc: Doc) => !doc.binned && !doc.template;

/** The document a page is inside of, unless that one is gone. */
export function parentOf(doc: Doc, docs: Docs): Doc | undefined {
  const parent = docs.get(doc.parent ?? '');
  if (!parent || (parent.binned && !doc.binned)) return undefined;
  // Two devices could each put one of two documents inside the other. Then the first of them is the outer one, so both can still be found.
  const seen = [doc.id];
  let up: Doc | undefined = parent;
  for (; up && !seen.includes(up.id); up = docs.get(up.parent ?? '')) seen.push(up.id);
  return up?.id === doc.id && seen.sort()[0] === doc.id ? undefined : parent;
}

/** The documents a page is inside of, the outermost first. */
export function pathOf(doc: Doc, docs: Docs): Doc[] {
  const path: Doc[] = [];
  for (let up = parentOf(doc, docs); up && !path.includes(up); up = parentOf(up, docs)) path.unshift(up);
  return path;
}

/** The folder a document is in. For a page inside another one, that is the folder of the outermost. For a template, the one its documents go into. */
export function folderOf(doc: Doc | undefined, { docs, folders }: { docs: Docs; folders: Folder[] }): Folder | undefined {
  const home = doc && (doc.template ? doc.template.into : (pathOf(doc, docs)[0] ?? doc).folder);
  return home ? folders.find((f) => f.id === home) : undefined;
}

/** Whether a document is right inside a folder, or for null at the top of the workspace, and not a page inside another document. */
export const isRightIn = (folder: string | null, doc: Doc, all: { docs: Docs; folders: Folder[] }) =>
  !parentOf(doc, all.docs) && (folderOf(doc, all)?.id ?? null) === folder;

const trees = new WeakMap<Docs, Map<string, Doc[]>>();
/** The pages right inside a document, in the order they were made. */
export function childrenOf(id: string, docs: Docs): Doc[] {
  let tree = trees.get(docs);
  if (!tree) {
    trees.set(docs, (tree = new Map()));
    for (const doc of [...docs.values()].filter((d) => d.parent).sort((a, b) => a.created - b.created)) {
      const up = parentOf(doc, docs)?.id;
      if (up) tree.set(up, [...(tree.get(up) ?? []), doc]);
    }
  }
  return tree.get(id) ?? [];
}

/** Every page inside a document, however deep. */
export const pagesIn = (id: string, docs: Docs): Doc[] => childrenOf(id, docs).flatMap((d) => [d, ...pagesIn(d.id, docs)]);

/** A document with the pages inside it that went to the Recycle Bin at the same moment, or didn't go at all. They go, come back and are deleted together. */
export const together = (doc: Doc, docs: Docs) => [doc, ...pagesIn(doc.id, docs).filter((d) => d.binned === doc.binned)];

/** A document can't go inside itself, or inside a page of its own: then nobody could find either. */
export const canGoIn = (id: string, into: string, docs: Docs) => id !== into && !pagesIn(id, docs).some((d) => d.id === into);
