import type { Folder } from './types.ts';

/** A folder and every folder inside it, however deep. */
export function branch(folders: Folder[], id: string): Set<string> {
  const inside = new Set([id]);
  // Walking through a Set also reaches what gets added on the way.
  for (const above of inside) for (const f of folders) if (f.parent === above) inside.add(f.id);
  return inside;
}
