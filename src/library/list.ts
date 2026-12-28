/** A section you made yourself. It holds the addresses of documents, folders and tags. */
export type Section = { id: string; name: string; holds: string[] };

/** What your sidebar shows, and in which order. */
export type List = {
  /** The links at the top. */
  rows: string[];
  /** The sections below them, yours among them. */
  sections: string[];
  /** Rows and sections you unticked. */
  off: string[];
  own: Section[];
};

export const plain: List = { rows: ['recents', 'inbox', 'assets'], sections: ['starred', 'folders', 'tags'], off: [], own: [] };

/** The full order after someone moved only the lines they can see. The others keep their places. */
export function reorder(all: string[], moved: string[]) {
  const next = moved.values();
  return all.map((id) => (moved.includes(id) ? next.next().value! : id));
}

/** Makes a saved list fit this version of Zuno: leaves out what it doesn't know, and adds what is new. */
export function tidy(saved: Partial<List> | null): List {
  const own = saved?.own ?? [];
  const known = (all: string[], order: string[] = []) => [...new Set([...order.filter((id) => all.includes(id)), ...all])];
  return {
    rows: known(plain.rows, saved?.rows),
    sections: known([...plain.sections, ...own.map((s) => s.id)], saved?.sections),
    off: saved?.off ?? [],
    own,
  };
}
