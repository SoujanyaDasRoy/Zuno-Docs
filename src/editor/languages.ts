import { Extension } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { langOf } from '../library/text.ts';

/** Notices which paragraphs are in Urdu, so they get the right letters, room and spelling check. */

// A block that hasn't changed is still the same object, so each block is looked at once.
const known = new WeakMap<Node, string | undefined>();
const look = (node: Node) => {
  if (!known.has(node)) known.set(node, langOf(node.textContent));
  return known.get(node);
};

const marks = (doc: Node) => {
  const found: Decoration[] = [];
  doc.descendants((node, pos) => {
    const lang = node.isTextblock && look(node);
    if (lang) found.push(Decoration.node(pos, pos + node.nodeSize, { lang }));
    return !node.isTextblock;
  });
  return DecorationSet.create(doc, found);
};

export const Languages = Extension.create({
  name: 'languages',
  addProseMirrorPlugins: () => [
    new Plugin<DecorationSet>({
      state: { init: (_, state) => marks(state.doc), apply: (tr, old) => (tr.docChanged ? marks(tr.doc) : old) },
      props: {
        decorations(state) {
          return this.getState(state);
        },
      },
    }),
  ],
});
