import type { Command } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { TextSelection, type Transaction } from '@tiptap/pm/state';

/** To the library a caption is a line of text like any other. But it belongs to its picture, so it never becomes a heading or part of a list. */
const isLine = (node: Node) => node.isTextblock && node.type.name !== 'figure';

type State = Pick<Transaction, 'doc' | 'selection'>;

/** Everything selected and where it is. In a table that can be several cells. */
export function selected({ doc, selection }: State) {
  const found: { node: Node; pos: number }[] = [];
  for (const { $from, $to } of selection.ranges) doc.nodesBetween($from.pos, $to.pos, (node, pos) => void found.push({ node, pos }));
  return found;
}

/** Whether a line is selected that can become another kind of line. */
export const hasLine = (state: State) => selected(state).some(({ node }) => isLine(node));

/** Where the first line starts, if there is one. A picture or a contents list may stand before it. */
export function firstLine(doc: Node) {
  let first: number | undefined;
  doc.descendants((node, pos) => {
    if (first === undefined && isLine(node)) first = pos + 1;
    return first === undefined;
  });
  return first;
}

/**
 * Adding something never takes the place of what is selected. This command comes first: it moves the cursor behind the selected words, or to a
 * new line under a selected block. From a caption it goes to a new line as well.
 */
export const after: Command = ({ tr, state }) => {
  const { paragraph } = state.schema.nodes;
  const $to = tr.doc.resolve(tr.selection.to);
  let at = $to.pos;
  if (!isLine($to.parent)) {
    let depth = $to.depth;
    while (!$to.node(depth).canReplaceWith($to.indexAfter(depth), $to.indexAfter(depth), paragraph)) depth--;
    if (depth < $to.depth) at = $to.after(depth + 1);
    tr.insert(at++, paragraph.create());
  }
  tr.setSelection(TextSelection.create(tr.doc, at));
  return true;
};
