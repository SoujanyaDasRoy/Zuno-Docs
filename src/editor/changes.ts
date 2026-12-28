import { Mark } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/** Shows what library/compare.ts marked in a text: the words that came and went, and what happened to a picture or a tick. */

const cutter = new Intl.Segmenter(undefined, { granularity: 'word' });
/** The sign before a change and this word stay on one line. */
export const firstWord = (text: string) => [...cutter.segment(text.slice(0, 80))][0]?.segment ?? '';

/** Where a sign goes: before the first word of each piece, and on everything that has no words of its own. */
export function signs(doc: Node): DecorationSet {
  const all: Decoration[] = [];
  doc.descendants((node, pos, parent, index) => {
    const { change } = node.attrs;
    if (change) all.push(Decoration.node(pos, pos + node.nodeSize, { class: `came-${change.way}`, 'data-n': String(change.n), 'data-say': change.say }));
    const mark = node.marks.find((m) => m.type.name === 'change');
    if (!mark || (index && mark.isInSet(parent!.child(index - 1).marks))) return;
    all.push(Decoration.inline(pos, pos + (firstWord(node.text ?? '').length || node.nodeSize), { class: 'sign-1' }));
  });
  return DecorationSet.create(doc, all);
}

export const Changes = Mark.create({
  name: 'change',
  // Around all other looks, so words that came or went together are one piece, whatever is bold in it.
  priority: 2000,
  addAttributes: () => ({ way: { default: 'in' }, n: { default: 0 } }),
  addGlobalAttributes: () => [
    {
      types: ['figure', 'file', 'equation', 'pageBreak', 'contents', 'horizontalRule', 'taskItem'],
      attributes: { change: { default: null, rendered: false } },
    },
  ],
  renderHTML: ({ mark }) => [mark.attrs.way === 'in' ? 'ins' : 'del', { 'data-n': mark.attrs.n }, 0],
  addProseMirrorPlugins: () => [new Plugin({ props: { decorations: ({ doc }) => signs(doc) } })],
});
