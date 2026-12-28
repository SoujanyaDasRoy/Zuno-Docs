import { Node, type Command } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { bracketed } from './figure.ts';

/** Selects the card right before (-1) or after (1) the line where the cursor is, so that only a second press of the key takes it out. As with a picture. */
export const select =
  (way: -1 | 1): Command =>
  ({ tr }) => {
    const { $from, empty } = tr.selection;
    const { size } = $from.parent.content;
    if (!empty || !size || $from.parentOffset !== (way < 0 ? 0 : size)) return false;
    const edge = tr.doc.resolve(way < 0 ? $from.before() : $from.after());
    const card = way < 0 ? edge.nodeBefore : edge.nodeAfter;
    if (card?.type.name !== 'file') return false;
    tr.setSelection(NodeSelection.create(tr.doc, way < 0 ? edge.pos - card.nodeSize : edge.pos)).scrollIntoView();
    return true;
  };

/** A file that can't stand in the text as it is, on a card with its name. `src` says which file; show.tsx draws the card. */
export const FileCard = Node.create({
  name: 'file',
  group: 'block',
  atom: true,
  addAttributes: () => ({ src: { default: '', rendered: false }, name: { default: '', rendered: false } }),
  parseHTML: () => [
    { tag: 'div[data-file]', getAttrs: (el) => !!el.dataset.file?.startsWith('picture:') && { src: el.dataset.file, name: el.textContent } },
  ],
  renderHTML: ({ node }) => ['div', { 'data-file': node.attrs.src }, node.attrs.name],
  renderText: ({ node }) => node.attrs.name,
  addKeyboardShortcuts: () => ({
    Backspace: ({ editor }) => editor.commands.command(select(-1)),
    Delete: ({ editor }) => editor.commands.command(select(1)),
  }),
  // It is read where the other links are, in schema.ts.
  renderMarkdown: (node) => `[${bracketed(node.attrs?.name)}](${node.attrs?.src})`,
});
