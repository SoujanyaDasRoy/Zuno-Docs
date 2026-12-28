import { folderOf } from './places.ts';
import type { Doc, Folder } from './types.ts';

/** What a template takes from a document. Its comments stay behind, and so do its old versions. */
export const toTemplate = (doc: Doc, name: string, into: string | null): Partial<Doc> => ({
  ...doc,
  title: name,
  template: { name, into },
  folder: null,
  parent: undefined,
  star: false,
  comments: [],
  from: undefined,
  binned: undefined,
});

/** What a new document takes from a template. From then on the two have nothing to do with each other. */
export const fromTemplate = (doc: Doc, all: { docs: ReadonlyMap<string, Doc>; folders: Folder[] }): Partial<Doc> => ({
  ...doc,
  template: undefined,
  folder: folderOf(doc, all)?.id ?? null,
  comments: [],
});
