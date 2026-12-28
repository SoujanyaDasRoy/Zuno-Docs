import { findFiles, kindOf, sift, type Asset, type FileFilter } from '../library/files.ts';
import type { Doc } from '../library/types.ts';
import { shared } from '../ui/shared.ts';

const orders = {
  new: { name: 'Newest first', by: (a: Asset, b: Asset) => b.added - a.added },
  old: { name: 'Oldest first', by: (a: Asset, b: Asset) => a.added - b.added },
  name: { name: 'By name', by: (a: Asset, b: Asset) => a.name.localeCompare(b.name, undefined, { numeric: true }) },
  big: { name: 'Biggest first', by: (a: Asset, b: Asset) => b.file.size - a.file.size },
};
type Order = keyof typeof orders;
export const orderNames = Object.entries(orders).map(([id, { name }]) => [id as Order, name] as const);

/** What you typed, chose and sorted by on the Assets page. It stays while you look at one of the files. */
export const view = shared<{ query: string; filter: FileFilter; order: Order }>({ query: '', filter: {}, order: 'new' });

/** The files that fit, in the order you chose. */
export const listed = (files: ReadonlyMap<string, Asset>, docs: ReadonlyMap<string, Doc>, { query, filter, order } = view.get()) =>
  findFiles([...files.values()], query)
    .map((found) => found.file)
    .filter(sift(filter, docs))
    .sort(orders[order].by);

/** The files before and after one, for the arrows beside it. */
export const beside = (all: Asset[], id: string) => {
  const at = all.findIndex((f) => f.id === id);
  return at < 0 ? [undefined, undefined] : [all[at - 1], all[at + 1]];
};

/** How many there are of each kind. */
export function perKind(all: Asset[]) {
  const counts = new Map<string, number>();
  for (const file of all) counts.set(kindOf(file), (counts.get(kindOf(file)) ?? 0) + 1);
  return counts;
}
