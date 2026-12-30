import { opensAs, renamed, viewType, type Asset } from '../library/files.ts';
import { changeFile } from '../library/library.ts';
import { openFile } from '../library/takeout.ts';
import { ask } from '../ui/Ask.tsx';
import type { MenuItem } from '../ui/Menu.tsx';

export const renameFile = (file: Asset) =>
  ask({
    title: 'Rename this file',
    label: 'File name',
    value: file.name,
    check: (name) => !name && 'Give the file a name first.',
    button: 'Rename',
    done: (name) => changeFile(file.id, { name: renamed(name, file.name) }),
  });

/** What you can do with a file, both in the list of files and on its own page. */
export const fileMenu = (file: Asset, onOpen: (file: Asset) => void, onBin: (file: Asset) => void): MenuItem[] => [
  { text: 'Rename', icon: 'pencil', pick: () => renameFile(file) },
  ...(opensAs(file)
    ? [{ text: 'Make a document from it', small: 'To edit its text. The file stays as it is.', icon: 'file-plus' as const, pick: () => onOpen(file) }]
    : []),
  ...(viewType(file) ? [{ text: 'Open in a new tab', icon: 'arrow-up-right' as const, pick: () => openFile(file) }] : []),
  'line',
  { text: 'Move to Recycle Bin', icon: 'trash-2', red: true, pick: () => onBin(file) },
];
