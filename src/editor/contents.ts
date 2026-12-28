import { getText, getTextSerializersFromSchema, Node } from '@tiptap/core';
import { Plugin, type EditorState } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { langOf } from '../library/text.ts';
import { startsOf } from './pages.ts';

export type Heading = { text: string; pos: number; deep: boolean; page?: number };

/** The headings of a document, and the page each one is on. Canvas has no pages. */
export function headingsOf(state: EditorState): Heading[] {
  const found: Heading[] = [];
  const starts = startsOf(state);
  const textSerializers = getTextSerializersFromSchema(state.schema);
  state.doc.forEach((node, pos) => {
    if (node.type.name !== 'heading') return;
    const text = getText(node, { textSerializers }).trim();
    if (!text) return;
    found.push({ text, pos, deep: node.attrs.level > 2, page: starts && 1 + starts.filter((start) => start <= pos).length });
  });
  return found;
}

export const jumpTo = (el: Element, block: ScrollLogicalPosition = 'start') =>
  el.scrollIntoView({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** Writes the headings of the document into its tables of contents. */
function write(view: EditorView, el: Element, headings: Heading[]) {
  const make = (tag: string, text: string, parent: Element) => {
    const made = parent.appendChild(document.createElement(tag));
    made.textContent = text;
    return made;
  };
  el.replaceChildren();
  make('b', 'Contents', el);
  if (!headings.length) make('p', 'The headings you write show up here.', el);
  headings.forEach(({ text, deep, page }, i) => {
    const row = make('button', '', el) as HTMLButtonElement;
    row.type = 'button';
    row.dir = 'auto';
    row.lang = langOf(text) ?? '';
    row.className = deep ? 'deep' : '';
    make('span', text, row);
    if (page) {
      row.setAttribute('aria-label', `${text}, page ${page}`);
      make('i', '', row);
      make('span', String(page), row).className = 'num';
    }
    row.onclick = () => jumpTo(view.nodeDOM(headingsOf(view.state)[i].pos) as Element);
  });
}

/**
 * A list of the headings, each with its page. It always says what the document says now, so the document keeps nothing but its place.
 * ponytail: it can't be cut in two, so one that is longer than a page makes that page longer.
 */
export const Contents = Node.create({
  name: 'contents',
  group: 'block',
  atom: true,
  parseHTML: () => [{ tag: 'nav[data-contents]' }],
  renderHTML: () => ['nav', { 'data-contents': '' }],
  addNodeView: () => () => {
    const dom = document.createElement('nav');
    dom.className = 'contents';
    dom.contentEditable = 'false';
    dom.setAttribute('aria-label', 'Table of contents');
    return { dom, stopEvent: (e) => !!(e.target as Element).closest('button') };
  },
  addProseMirrorPlugins: () => [
    new Plugin({
      view: (view) => {
        const written = new WeakMap<Element, string>();
        const update = () => {
          const all = view.dom.querySelectorAll('.contents');
          if (!all.length) return;
          const headings = headingsOf(view.state);
          const say = JSON.stringify(headings.map(({ text, deep, page }) => [text, deep, page]));
          for (const el of all) {
            if (written.get(el) === say) continue;
            written.set(el, say);
            write(view, el, headings);
          }
        };
        update();
        return { update };
      },
    }),
  ],
  markdownTokenName: 'contents',
  // Many programs that read Markdown know this sign.
  markdownTokenizer: {
    name: 'contents',
    level: 'block',
    start: (text) => text.search(/^\[TOC\][ \t]*$/im),
    tokenize: (text) => {
      const raw = /^\[TOC\][ \t]*(?:\n+|$)/i.exec(text)?.[0];
      return raw ? { type: 'contents', raw } : undefined;
    },
  },
  parseMarkdown: () => ({ type: 'contents' }),
  renderMarkdown: () => '[TOC]',
});
