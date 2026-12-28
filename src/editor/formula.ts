import { Node, nodeInputRule, type Editor } from '@tiptap/core';
import { Fragment, type Node as Block } from '@tiptap/pm/model';
import { NodeSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import type { Piece } from '../library/types.ts';

/** Equations, written in LaTeX: one on its own line, or a small one inside a sentence. */

export const isFormula = (node?: Block | null) => node?.type.name === 'equation' || node?.type.name === 'formula';

// ---------- drawing ----------

let temml: typeof import('temml').default | undefined;
/**
 * What draws equations comes along only once a document has one.
 * ponytail: the letters come from the maths font of each computer, so an equation can be a little wider or narrower on another one.
 */
export const load = async () => {
  const [found] = await Promise.all([import('temml'), import('temml/dist/Temml-Local.css')]);
  temml = found.default;
};

/** What is wrong with a formula, in plain words. Nothing if it can be drawn. */
export function mistakeOf(tex: string): string | undefined {
  try {
    temml?.renderToString(tex, { throwOnError: true });
  } catch (error) {
    return mistakeIn(error, tex);
  }
}

const many = (text: string, sign: string) => text.replaceAll(`\\${sign}`, '').split(sign).length;
export function mistakeIn(error: unknown, tex: string): string {
  const { message } = error as Error;
  const says = (pattern: RegExp) => pattern.exec(message)?.[1];
  let found: string | undefined;
  if (says(/(expected '}')/i)?.length && many(tex, '{') > many(tex, '}')) return 'A } is missing at the end.';
  if (says(/(expected ']')/i)) return 'A ] is missing at the end.';
  if (says(/(Unexpected end of input)/)) return 'Something is missing at the end.';
  if ((found = says(/Expected group after '(.+?)'/))) return `Something is missing after ${found}.`;
  if ((found = says(/Unsupported function name: (\\\S+)/))) return `Zuno doesn’t know ${found}.`;
  if ((found = says(/No such environment: (\S+)/))) return `Zuno doesn’t know \\begin{${found}}.`;
  if (says(/Expected '(\\right)'/)) return '\\left needs a \\right.';
  if (says(/(or \\end)/)) return '\\begin needs an \\end.';
  if ((found = says(/Double (super|sub)script/)))
    return `Two ${found === 'super' ? 'powers' : 'small letters below'} in a row. Put { } around the first part.`;
  if (says(/Unexpected character: '(\\)'/)) return 'After \\ comes a name, as in \\pi.';
  if ((found = says(/(?:Expected 'EOF', got|Can't use function) '(.+?)'/))) return found === '}' ? 'There is a } too many.' : `${found} can’t stand here.`;
  return 'Zuno can’t read this formula yet.';
}

/** People copy formulas with the dollar signs that Markdown needs around them. */
export const cleanTex = (tex: string) => /^(\$\$?)([^$]+)\1$/.exec(tex.trim())?.[2].trim() ?? tex;

// ---------- in the document ----------

/** Where a formula was before it moved, to bring it back to the very same place. */
type Back = { from: number; to: number; nodes: Fragment; at: number };

/** Moves a formula from its own line into the text, or out of the text onto its own line. */
export function moveFormula(state: EditorState, pos: number, back?: Back): { tr: Transaction; pos: number; back: Back } {
  const { doc, tr, schema } = state;
  const node = doc.nodeAt(pos)!;
  const $pos = doc.resolve(pos);
  const { equation, formula, paragraph } = schema.nodes;
  /** Puts `nodes` in place of a part of the document. The formula stands `at` places after the start of that part. */
  const swap = (from: number, to: number, nodes: Fragment, at: number) => {
    tr.replaceWith(from, to, nodes);
    tr.setNodeAttribute(from + at, 'tex', node.attrs.tex);
    tr.setSelection(NodeSelection.create(tr.doc, from + at));
    return { tr, pos: from + at, back: { from, to: from + nodes.size, nodes: doc.slice(from, to).content, at: pos - from } };
  };
  if (back) return swap(back.from, back.to, back.nodes, back.at);

  if (node.type === formula) {
    const line = $pos.parent;
    const box = $pos.node(-1);
    const part = (from: number, to: number) => line.copy(line.content.cut(from, to));
    const above = part(0, $pos.parentOffset);
    const below = part($pos.parentOffset + 1, line.content.size);
    // A list item starts with a line of text, even if that is empty.
    const first = !above.content.size && box.canReplaceWith($pos.index(-1), $pos.indexAfter(-1), equation) ? [] : [above];
    const nodes = [...first, equation.create(node.attrs), ...(below.content.size ? [below] : [])];
    return swap($pos.before(), $pos.after(), Fragment.from(nodes), first.length ? above.nodeSize : 0);
  }

  const before = $pos.nodeBefore;
  if (before?.type !== paragraph) return swap(pos, pos + 1, Fragment.from(paragraph.create(null, formula.create(node.attrs))), 1);
  const space = before.content.size && !/\s$/.test(before.textContent) ? [schema.text(' ')] : [];
  const text = before.content.append(Fragment.from([...space, formula.create(node.attrs)]));
  return swap(pos - before.nodeSize, pos + 1, Fragment.from(before.copy(text)), text.size);
}

/** Makes everything that changed since `before` one step to undo. Those changes must have stayed out of the history. */
export function oneStep(editor: Editor, before: Block) {
  const { doc, selection } = editor.state;
  const from = before.content.findDiffStart(doc.content);
  if (from === null) return;
  const ends = before.content.findDiffEnd(doc.content)!;
  // Seen from the end, the change can seem to stop before it starts, as when one of two equal letters goes away.
  const more = Math.max(0, from - Math.min(ends.a, ends.b));
  const [old, now] = [ends.a + more, ends.b + more];
  const { view } = editor;
  view.dispatch(view.state.tr.replace(from, now, before.slice(from, old)).setMeta('addToHistory', false));
  const tr = view.state.tr.replace(from, old, doc.slice(from, now));
  view.dispatch(tr.setSelection(selection.getBookmark().resolve(tr.doc)));
}

const make = (name: string, inline: boolean) =>
  Node.create({
    name,
    group: inline ? 'inline' : 'block',
    inline,
    atom: true,
    addAttributes: () => ({
      tex: { default: '', parseHTML: (el) => el.dataset.tex, renderHTML: ({ tex }) => ({ 'data-tex': tex }) },
    }),
    parseHTML: () => [{ tag: `${inline ? 'span' : 'div'}[data-tex]` }],
    renderHTML: ({ node, HTMLAttributes }) => [inline ? 'span' : 'div', HTMLAttributes, node.attrs.tex],
    renderText: ({ node }) => node.attrs.tex,
    addNodeView: () => (view) => {
      const dom = document.createElement(inline ? 'span' : 'div');
      dom.className = inline ? 'eq in' : 'eq';
      let { tex } = view.node.attrs;
      /** Puts words in its place: what you typed, if that can't be drawn. */
      const words = (text: string, tag: 'code' | 'span') => {
        const el = document.createElement(tag);
        el.textContent = text;
        dom.replaceChildren(el);
      };
      const draw = () => {
        if (!tex.trim()) return words('New equation', 'span');
        if (!temml) return void load().then(draw, () => words(tex, 'code'));
        try {
          const made = document.createElement('span');
          temml.render(tex, made, { displayMode: !inline, throwOnError: true });
          dom.replaceChildren(...made.childNodes);
        } catch {
          // While you type, most of the time something isn't finished. The last one that could be drawn stays until you are done.
          if (!dom.matches('.now') || !dom.querySelector('math')) words(tex, 'code');
        }
      };
      draw();
      return {
        dom,
        update: (node) => {
          if (node.type !== view.node.type) return false;
          if (node.attrs.tex !== tex) {
            ({ tex } = node.attrs);
            draw();
          }
          return true;
        },
        selectNode: () => dom.classList.add('now'),
        deselectNode: () => {
          dom.classList.remove('now');
          draw();
        },
        ignoreMutation: () => true,
      };
    },
  });

// The rules many programs share: no space inside the signs, and no digit after them. That tells $x$ from "$5 and $6".
const BIG = /^\$\$[ \t]*\n?((?:\\.|[^\\$])+?)\n?[ \t]*\$\$[ \t]*(?:\n+|$)/;
const SMALL = /\$\$((?:\\.|[^\\$\n])+?)\$\$|\$(?![\s$])((?:\\.|[^\\$\n])*?(?:\\.|[^\\$\s]))\$(?![\d$])/;

export const Equation = make('equation', false).extend({
  markdownTokenName: 'equation',
  markdownTokenizer: {
    name: 'equation',
    level: 'block',
    start: (text) => text.search(/^\$\$(?=[^$]+\$\$[ \t]*$)/m),
    tokenize: (text) => {
      const [raw, tex] = BIG.exec(text) ?? [];
      return raw ? { type: 'equation', raw, text: tex.trim() } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: 'equation', attrs: { tex: token.text } }),
  // An empty line would end the paragraph, and the formula with it.
  renderMarkdown: ({ attrs }) => (attrs?.tex.trim() ? `$$\n${attrs.tex.trim().replace(/\n\s*\n/g, '\n')}\n$$` : ''),
});

/** A formula somebody has just typed. While they type nobody knows what comes next, so it needs a letter, and "$5k-" isn't one yet. */
export const TYPED = /(?:^|[\s(])(\$((?=[^$]*[a-z\\])[^\s$](?:[^$]*[^\s$\-–+/])?)\$)$/i;

export const Formula = make('formula', true).extend({
  addInputRules() {
    return [nodeInputRule({ find: TYPED, type: this.type, getAttributes: ([, , tex]) => ({ tex }) })];
  },
  markdownTokenName: 'formula',
  markdownTokenizer: {
    name: 'formula',
    level: 'inline',
    start: (text) => text.search(SMALL),
    tokenize: (text) => {
      const found = SMALL.exec(text);
      return found?.index === 0 ? { type: 'formula', raw: found[0], text: (found[1] ?? found[2]).trim() } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: 'formula', attrs: { tex: token.text } }),
  renderMarkdown: ({ attrs }) => (attrs?.tex.trim() ? `$${attrs.tex.trim().replace(/\s*\n\s*/g, ' ')}$` : ''),
});

/** Text with dollar signs that Markdown would take for a formula gets them marked, so it stays text. */
export function guardMoney(piece: Piece, mark: string): Piece {
  if (!piece.content || piece.type === 'codeBlock') return piece;
  if (!piece.content.some((c) => c.text)) return { ...piece, content: piece.content.map((c) => guardMoney(c, mark)) };
  let said = '';
  const real = new Set<number>();
  for (const c of piece.content) {
    if (c.type === 'formula') real.add(said.length);
    said += c.type === 'formula' ? `$${c.attrs!.tex}$` : (c.text ?? '\n');
  }
  const taken = [...said.matchAll(new RegExp(SMALL, 'g'))].some((found) => !real.has(found.index)) || /^\$\$/.test(said);
  if (!taken) return piece;
  const code = (c: Piece) => c.marks?.some((m) => m.type === 'code');
  return { ...piece, content: piece.content.map((c) => (c.text && !code(c) ? { ...c, text: c.text.replaceAll('$', mark) } : c)) };
}
