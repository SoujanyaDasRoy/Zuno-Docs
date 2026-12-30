import { duplicate, edit, save } from '../library/library.ts';
import type { Doc } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import type { MenuItem } from '../ui/Menu.tsx';

const rename = (doc: Doc) =>
  ask({
    title: 'Rename this document',
    label: 'Document name',
    value: doc.title,
    check: (name) => !name && 'Give the document a name first.',
    button: 'Rename',
    done: (title) => edit(doc.id, { title }),
  });

/** What you can do with a document, on its card and in the sidebar. */
export const docMenu = (doc: Doc, onMove: (doc: Doc) => void, onBin: (doc: Doc) => void): MenuItem[] => [
  { text: doc.star ? 'Remove the star' : 'Star', icon: 'star', pick: () => save(doc.id, { star: !doc.star }) },
  { text: 'Rename', icon: 'pencil', pick: () => rename(doc) },
  { text: 'Move to a folder', icon: 'folder-input', pick: () => onMove(doc) },
  { text: 'Duplicate', icon: 'copy', pick: () => duplicate(doc) },
  'line',
  { text: 'Move to Recycle Bin', icon: 'trash-2', red: true, pick: () => onBin(doc) },
];
