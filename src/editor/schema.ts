import { Extension, Mark, mergeAttributes, Node, textblockTypeInputRule, type Extensions, type NodeConfig } from '@tiptap/core';
import { Heading } from '@tiptap/extension-heading';
import { Highlight } from '@tiptap/extension-highlight';
import { isAllowedUri } from '@tiptap/extension-link';
import { OrderedList, TaskItem, TaskList } from '@tiptap/extension-list';
import { TextAlign } from '@tiptap/extension-text-align';
import { StarterKit } from '@tiptap/starter-kit';
import { library, nameOf } from '../library/library.ts';
import { docIn, to } from '../library/links.ts';
import { svg } from '../ui/icons.ts';
import { codeBlock } from './code.ts';
import { Contents } from './contents.ts';
import { Figure, notInCaptions, unbracketed } from './figure.ts';
import { FileCard } from './file.ts';
import { Equation, Formula } from './formula.ts';
import { tables } from './tables.ts';
import { POINTS, readSize } from './words.ts';

/**
 * What a document can contain. The editor, the Markdown converter and the tests all use this one list.
 * Only this folder knows about Tiptap. The rest of Zuno sees documents as plain data (Piece in library/types.ts).
 */

/** The title is kept apart from the text, so the biggest heading inside a document is level 2. */
const Headings = Heading.extend({
  parseMarkdown: (token, h) =>
    h.createNode('heading', { level: Math.min(3, Math.max(2, token.depth ?? 2)) }, h.parseInline(token.tokens ?? [])),
  addInputRules() {
    return [
      textblockTypeInputRule({ find: /^##?\s$/, type: this.type, getAttributes: { level: 2 } }),
      textblockTypeInputRule({ find: /^###\s$/, type: this.type, getAttributes: { level: 3 } }),
    ].map(notInCaptions);
  },
}).configure({ levels: [2, 3] });

/** An opening paragraph, set a little larger. */
const Lead = Extension.create({
  name: 'lead',
  addGlobalAttributes: () => [
    {
      types: ['paragraph'],
      attributes: {
        lead: {
          default: false,
          keepOnSplit: false,
          parseHTML: (el) => el.classList.contains('lead'),
          renderHTML: (a) => (a.lead ? { class: 'lead' } : {}),
        },
      },
    },
  ],
});

/** The space between the lines of a paragraph or heading, where it isn't the usual. */
const Lines = Extension.create({
  name: 'lines',
  addGlobalAttributes: () => [
    {
      types: ['paragraph', 'heading'],
      attributes: {
        lines: {
          default: null,
          parseHTML: (el) => el.dataset.lines ?? null,
          renderHTML: ({ lines }) => (lines ? { 'data-lines': lines } : {}),
        },
      },
    },
  ],
});

/** How some words look. Markdown has no sign for a font, a weight, a size or a colour, so there the words stay and the look goes. */
const look = (name: string, excludes = name, read = (said: string): unknown => said, style?: (value: unknown) => string) =>
  Mark.create({
    name,
    excludes,
    addAttributes: () => ({
      value: {
        default: null,
        parseHTML: (el) => read(el.getAttribute(`data-${name}`)!),
        renderHTML: ({ value }) => ({ [`data-${name}`]: value, style: style?.(value) }),
      },
    }),
    parseHTML: () => [{ tag: `span[data-${name}]` }],
    renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
  });

/** Marks the words a comment is about. What was said is kept with the document, not in its text. */
export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,
  excludes: '',
  addAttributes: () => ({ id: { default: null, parseHTML: (el) => el.dataset.comment, renderHTML: (a) => ({ 'data-comment': a.id }) } }),
  parseHTML: () => [{ tag: 'span[data-comment]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
  renderMarkdown: (node, h) => h.renderChildren(node),
});

/** Check boxes in the text look like the ones everywhere else. Where you can only read, you can't tick them. */
const Task = TaskItem.extend({
  addNodeView() {
    const draw = this.parent!()!;
    return (props) => {
      const view = draw(props);
      const box = (view.dom as Element).querySelector('input')!;
      box.className = 'check';
      box.disabled = !props.editor.isEditable;
      // Switching a box on or off isn't a change to the text.
      return { ...view, ignoreMutation: (m) => m.type !== 'selection' && !view.contentDOM!.contains(m.target) };
    };
  },
});

export const titleOf = (id: string) => {
  const doc = library().docs.get(id);
  return doc ? nameOf(doc) : 'A deleted document';
};

/** A link to another document. It always shows that document's current title. */
export const DocLink = Node.create({
  name: 'docLink',
  priority: 1001, // ahead of ordinary links, which would also match
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: { default: null, parseHTML: (el) => docIn(el.getAttribute('href') ?? ''), renderHTML: (a) => ({ href: to.doc(a.id) }) },
  }),
  parseHTML: () => [{ tag: 'a.ref', priority: 60 }],
  renderHTML: ({ node, HTMLAttributes }) => ['a', mergeAttributes({ class: 'ref' }, HTMLAttributes), titleOf(node.attrs.id)],
  renderText: ({ node }) => titleOf(node.attrs.id),
  // The Markdown converter asks only the first one that knows links, so this one reads the ordinary links too, and the files.
  markdownTokenName: 'link',
  parseMarkdown: ({ href = '', title, text, tokens = [] }, h) => {
    const id = docIn(href);
    if (id) return { type: 'docLink', attrs: { id } };
    if (href.startsWith('picture:')) return { type: 'file', attrs: { src: href, name: unbracketed(text) } };
    return isAllowedUri(href) ? h.applyMark('link', h.parseInline(tokens), { href, title: title || null }) : h.parseInline(tokens);
  },
  renderMarkdown: (node) => `[${titleOf(node.attrs?.id)}](${to.doc(node.attrs?.id)})`,
});

/** Whatever comes after it starts on a new page. */
const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML: () => [{ tag: 'div[data-break]' }],
  renderHTML: () => ['div', { 'data-break': '', style: 'page-break-after: always' }],
  // A dashed line that says what it is. Editor.tsx hears the button.
  addNodeView: () => () => {
    const dom = document.createElement('div');
    dom.className = 'pb';
    dom.contentEditable = 'false';
    dom.innerHTML = `<span>Page break<button type="button" tabindex="-1" aria-label="Remove this page break" title="Remove this page break">${svg('x', 14)}</button></span>`;
    return { dom };
  },
  markdownTokenName: 'pageBreak',
  // Other programs that read Markdown leave out what stands between these signs, so there it does no harm.
  markdownTokenizer: {
    name: 'pageBreak',
    level: 'block',
    start: (text) => text.search(/^<!--\s*page\s*break\s*-->/im),
    tokenize: (text) => {
      const raw = /^<!--\s*page\s*break\s*-->[ \t]*(?:\n+|$)/i.exec(text)?.[0];
      return raw ? { type: 'pageBreak', raw } : undefined;
    },
  },
  parseMarkdown: () => ({ type: 'pageBreak' }),
  renderMarkdown: () => '<!-- page break -->',
});

/** In a table a new line is written as <br>, because each row has to stay on one line. */
const tagBreak = {
  name: 'br',
  level: 'inline' as const,
  start: (text: string) => text.search(/<br\s*\/?>/i),
  tokenize: (text: string) => {
    const raw = /^<br\s*\/?>/i.exec(text)?.[0];
    return raw ? { type: 'br', raw } : undefined;
  },
};

/**
 * The library reads numbered lists in a way of its own. It takes "J. Smith wrote this" for one and loses the J, and it stumbles over check
 * boxes inside them. This way they are read like bulleted ones.
 */
const numbered: Partial<NodeConfig> = {
  markdownTokenizer: { ...OrderedList.config.markdownTokenizer!, tokenize: () => undefined },
  parseMarkdown: (token, h) => (token.type === 'list' && token.ordered ? { type: 'orderedList', attrs: { start: token.start || 1 }, content: h.parseChildren(token.items!) } : []),
};

/** Words after check boxes inside a list reach the library as raw text, with all their signs. As a paragraph they are read like any other. */
const item: Partial<NodeConfig> = {
  parseMarkdown(token, h) {
    return this.parent!({ ...token, tokens: token.tokens?.map((t) => (t.type === 'text' && t.tokens ? { ...t, type: 'paragraph' } : t)) }, h);
  },
};

const Kit = StarterKit.extend({
  addExtensions() {
    return this.parent!().map((part) => {
      if (part.name === 'codeBlock') return (part as Node).extend(codeBlock);
      if (part.name === 'hardBreak') return (part as Node).extend({ markdownTokenizer: tagBreak });
      if (part.name === 'orderedList') return (part as Node).extend(numbered);
      if (part.name === 'listItem') return (part as Node).extend(item);
      // Words are light or bold, never both.
      return part.name === 'bold' ? (part as Mark).extend({ excludes: 'bold weight' }) : part;
    });
  },
});

export const schema: Extensions = [
  // Zuno adds the empty last line itself, when someone clicks below the text. The built-in one would count as an edit just for opening a document.
  Kit.configure({
    heading: false,
    trailingNode: false,
    blockquote: { HTMLAttributes: { class: 'said c-yellow' } },
    link: { defaultProtocol: 'https' },
    dropcursor: { color: 'var(--ring)', width: 3 },
  }),
  Headings,
  Lead,
  Lines,
  TaskList,
  Task.configure({
    nested: true,
    a11y: { checkboxLabel: (node, checked) => `${checked ? 'Done' : 'To do'}: ${node.textContent || 'empty item'}` },
  }),
  ...tables,
  Highlight,
  look('font'),
  look('weight', 'weight bold'),
  look('points', undefined, readSize, (value) => `font-size: calc(${Number(value) || POINTS} / ${POINTS} * var(--size))`),
  look('ink'),
  TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['start', 'center', 'end'] }),
  CommentMark,
  DocLink,
  Figure,
  FileCard,
  PageBreak,
  Contents,
  Equation,
  Formula,
];
