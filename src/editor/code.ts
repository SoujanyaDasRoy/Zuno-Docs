import type { NodeConfig } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { svg } from '../ui/icons.ts';
import { notInCaptions } from './figure.ts';

/** Code: its language, its colours, and the two buttons above it. */

type Lang = { id: string; name: string; short: string[] };
/** `short` holds the other names people write after ``` in Markdown. */
export const langs: Lang[] = [
  ['', 'Plain text', 'text txt plain plaintext'],
  ['bash', 'Bash', 'sh zsh'],
  ['c', 'C', 'h'],
  ['csharp', 'C#', 'cs'],
  ['cpp', 'C++', 'cc hpp cxx'],
  ['css', 'CSS', ''],
  ['diff', 'Diff', 'patch'],
  ['go', 'Go', 'golang'],
  ['graphql', 'GraphQL', 'gql'],
  ['html', 'HTML', 'xhtml svg'],
  ['ini', 'INI', 'toml'],
  ['java', 'Java', 'jsp'],
  ['javascript', 'JavaScript', 'js jsx mjs cjs'],
  ['json', 'JSON', 'jsonc'],
  ['kotlin', 'Kotlin', 'kt kts'],
  ['less', 'Less', ''],
  ['lua', 'Lua', ''],
  ['makefile', 'Makefile', 'mk make'],
  ['markdown', 'Markdown', 'md'],
  ['objectivec', 'Objective-C', 'objc mm'],
  ['perl', 'Perl', 'pl pm'],
  ['php', 'PHP', ''],
  ['python', 'Python', 'py'],
  ['r', 'R', ''],
  ['ruby', 'Ruby', 'rb'],
  ['rust', 'Rust', 'rs'],
  ['scss', 'SCSS', ''],
  ['shell', 'Shell', 'console'],
  ['sql', 'SQL', ''],
  ['swift', 'Swift', ''],
  ['typescript', 'TypeScript', 'ts tsx mts cts'],
  ['vbnet', 'Visual Basic', 'vb'],
  ['xml', 'XML', 'rss xsd'],
  ['yaml', 'YAML', 'yml'],
].map(([id, name, short]) => ({ id, name, short: short.split(' ').filter(Boolean) }));

const langOf = (id: string) => langs.find((l) => l.id === id || l.short.includes(id));
export const nameOfLang = (id: string | null) => langOf(id?.toLowerCase() ?? '')?.name ?? id!;
export const isLang = (lang: Lang, id: string | null) => langOf(id?.toLowerCase() ?? '') === lang;
export function findLangs(words: string) {
  const q = words.trim().toLowerCase();
  return langs.filter(({ name, short }) => name.toLowerCase().includes(q) || short.some((s) => s.startsWith(q)));
}

// ---------- colours ----------

type Branch = { type: string; value?: string; properties?: { className?: unknown }; children?: Branch[] };
/** Every part of the code that means something, such as a keyword or a number. words.css gives each kind its colour. */
export function piecesOf(root: unknown) {
  const found: { from: number; to: number; kind: string }[] = [];
  let at = 0;
  const walk = ({ value, properties, children }: Branch, kind: string) => {
    const own = (properties?.className as string[] | undefined)?.join(' ') ?? kind;
    if (value !== undefined) {
      if (own) found.push({ from: at, to: at + value.length, kind: own });
      at += value.length;
    }
    children?.forEach((child) => walk(child, own));
  };
  walk(root as Branch, '');
  return found;
}

let low: ReturnType<typeof import('lowlight').createLowlight> | undefined;
/** What knows about languages comes along only once a document has code in one. */
export const load = async () => {
  const { common, createLowlight } = await import('lowlight');
  low ??= createLowlight(common);
};
/** The parts of a text of code that get a colour. None until it is loaded, or in a language it doesn't know. */
export const partsOf = (text: string, language: string) => (language && low?.registered(language) ? piecesOf(low.highlight(language, text)) : []);

// A block that hasn't changed is still the same object, so each one is coloured once.
// ponytail: every letter you type colours its whole block again, which only gets slow in blocks of thousands of lines.
const known = new WeakMap<Node, ReturnType<typeof piecesOf>>();
const look = (node: Node) => {
  if (!low) return [];
  if (!known.has(node)) known.set(node, partsOf(node.textContent, node.attrs.language));
  return known.get(node)!;
};

const eachCode = (doc: Node, tell: (node: Node, pos: number) => void) =>
  doc.descendants((node, pos) => {
    if (node.type.name === 'codeBlock') tell(node, pos);
    return !node.isTextblock;
  });

const key = new PluginKey<DecorationSet>('code');
const paint = (doc: Node) => {
  const marks: Decoration[] = [];
  eachCode(doc, (node, pos) => {
    for (const { from, to, kind } of look(node)) marks.push(Decoration.inline(pos + 1 + from, pos + 1 + to, { class: kind }));
  });
  return DecorationSet.create(doc, marks);
};

// ---------- the block ----------

/** Editor.tsx hears the two buttons, by their `data-code`. */
const buttons = `<button type="button" class="btn ghost" data-code="language" aria-haspopup="dialog"><span></span>${svg('chevron-down', 14)}</button><button type="button" class="btn ghost" data-code="copy">${svg('copy')}<span>Copy</span></button>`;

export const codeBlock: Partial<NodeConfig> = {
  addInputRules() {
    return this.parent!().map(notInCaptions);
  },
  addNodeView: () => (view) => {
    const dom = document.createElement('div');
    dom.className = 'codebox';
    const head = dom.appendChild(document.createElement('header'));
    head.contentEditable = 'false';
    head.innerHTML = buttons;
    const pre = dom.appendChild(document.createElement('pre'));
    pre.dir = 'ltr';
    const code = pre.appendChild(document.createElement('code'));
    const [button] = head.children;
    const name = (node: typeof view.node) => {
      const said = nameOfLang(node.attrs.language);
      button.firstElementChild!.textContent = said;
      button.setAttribute('aria-label', `Language: ${said}`);
    };
    name(view.node);
    return {
      dom,
      contentDOM: code,
      update: (node) => node.type === view.node.type && (name(node), true),
      stopEvent: (e) => head.contains(e.target as Element),
      ignoreMutation: (change) => change.type !== 'selection' && !code.contains(change.target),
    };
  },
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin<DecorationSet>({
        key,
        state: {
          init: (_, state) => paint(state.doc),
          apply: (tr, old) => (tr.docChanged || tr.getMeta(key) ? paint(tr.doc) : old),
        },
        props: {
          decorations(state) {
            return key.getState(state);
          },
        },
        view: (view) => {
          let asked = false;
          const ask = () => {
            if (asked || low) return;
            eachCode(view.state.doc, (node) => (asked ||= !!node.attrs.language));
            if (asked)
              load().then(
                () => !view.isDestroyed && view.dispatch(view.state.tr.setMeta(key, true)),
                // Without it the code is all one colour, and everything else works.
                (error) => console.error(error),
              );
          };
          ask();
          return { update: ask };
        },
      }),
    ];
  },
};
