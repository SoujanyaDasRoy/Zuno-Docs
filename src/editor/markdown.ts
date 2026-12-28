import { extensions, getSchema } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { Mark, type Node, type NodeType } from '@tiptap/pm/model';
import { headingOf } from '../library/places.ts';
import type { Doc, Piece } from '../library/types.ts';
import { guardMoney } from './formula.ts';
import { schema } from './schema.ts';

/** Markdown is a way in and out of Zuno. Documents are kept in Zuno's own form, which can hold more. */
const converter = new MarkdownManager({ extensions: schema });
// A picture written as <img> can stand in the middle of a sentence. The library would leave it out there, so tell it that it may stay.
converter['getInlineNodeTypes']().add('figure').add('file');
/** The same rules as in the editor, which also gives every block a direction for its text. */
export const rules = getSchema([...schema, extensions.TextDirection.configure({ direction: 'auto' })]);

/** A first line such as "# Title", or a line underlined with "===", is the title. */
const TITLE = /^\s*(?:#[ \t]+(.+?)[ \t]*#*[ \t]*|([^\n]+)\n=+[ \t]*)(?:\n|$)/;
/** Either a whole block of code, or a line of a list with nothing on it. The converter only sees those with a space after a check box, or none after another sign. */
const BARE = /^(```|~~~)[^]*?(?:^\1|(?![^]))|^([ \t>]*(?:[-+*]|\d{1,9}[.)]))(?:[ \t]+(\[[ xX]\]))?[ \t]*$/gm;

export function read(source: string): { title: string; doc: Node } {
  const text = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(BARE, (all, code, sign, box) => (code ? all : sign + (box ? ` ${box} ` : '')));
  const found = TITLE.exec(text);
  const line = found?.[1] ?? found?.[2] ?? '';
  const parse = (part: string) => (converter.parse(part) as Piece).content?.flatMap((piece) => fit(piece)) ?? [];
  const top = line ? parse(line) : [];
  const title = (top.find((node) => node.isTextblock && node.type.name !== 'figure')?.textContent || line).trim();
  // A title holds only words, so a picture or a file in it goes under it.
  const under = top.filter((node) => ['figure', 'file'].includes(node.type.name));
  return { title, doc: rules.topNodeType.createAndFill(null, [...under, ...parse(found ? text.slice(found[0].length) : text)])! };
}

export function fromMarkdown(source: string): { title: string; body: Piece } {
  const { title, doc } = read(source);
  return { title, body: doc.toJSON() };
}

/**
 * Makes a piece that was read follow the rules of a document. Markdown allows more: an empty quote, or a picture in the middle of a sentence.
 * In Zuno a picture is a block, so the sentence is split around it.
 */
function fit(piece: Piece, parent?: NodeType): Node[] {
  if (piece.type === 'text') {
    // "&nbsp;" on its own stands for an empty line.
    if (!piece.text || piece.text === '&nbsp;') return [];
    const marks = (piece.marks ?? []).reduce<readonly Mark[]>((set, m) => Mark.fromJSON(rules, m).addToSet(set), Mark.none);
    // A line goes on where the next one starts.
    return [rules.text(parent?.spec.code ? piece.text : piece.text.replaceAll('\n', ' '), marks)];
  }
  const type = rules.nodes[piece.type];
  // The library leaves some of the spaces that put a paragraph under a line of a list.
  const under = piece.type === 'paragraph' && parent?.spec.defining;
  const inside = (under ? near(piece.content) : (piece.content ?? [])).flatMap((c) => fit(c, type));
  const make = (content: Node[]) => type.createAndFill(piece.attrs, content);
  if (type.isLeaf) return [make([])!];
  // Words need a paragraph around them, unless they are in one.
  const parts: (Node | Node[])[] = [];
  for (const node of inside) {
    const last = parts.at(-1);
    if (!node.isInline) parts.push(node);
    else if (Array.isArray(last)) last.push(type.inlineContent ? node.mark(type.allowedMarks(node.marks)) : node);
    else parts.push([type.inlineContent ? node.mark(type.allowedMarks(node.marks)) : node]);
  }
  if (type.inlineContent) return parts.length ? parts.map((part) => (Array.isArray(part) ? make(part)! : part)) : [make([])!];
  const blocks = parts.map((part) => (Array.isArray(part) ? rules.nodes.paragraph.create(null, part) : part));
  const whole = make(blocks);
  return whole ? [whole] : blocks;
}

/** The same words, without the spaces that a line starts with. In Markdown those mean nothing, or something else. */
const near = (content: Piece[] = []) =>
  content
    .map((c, i) => (c.text && (!i || content[i - 1].type === 'hardBreak') ? { ...c, text: c.text.trimStart() } : c))
    .filter((c) => c.text !== '');

/** These stand in for signs until everything else has been written, so they aren't taken for text. */
const MONEY = '\uE000';
const TEXT = '\uE001';
const SPACE = '\uE002';
const NOTHING = '\uE003';
const EMPTY = '\uE004';
const signs: Record<string, string> = { [MONEY]: '\\$', [TEXT]: '\\', [SPACE]: '&#32;', [` ${NOTHING}`]: '', [EMPTY]: '&nbsp;' };

/** Where a line starts like a heading, a list or a rule. */
const STARTS = /^[ \t]*(?=(?:#{1,6}|[-+])(?:\s|$)|--|=+[ \t]*$)|^[ \t]*\d{1,9}(?=[.)](?:\s|$))/gm;
/** Where a heading ends in signs. Markdown would leave them out. */
const ENDS = /(?:^|\s)(?=#+\s*$)/g;

/** Text that Markdown would take for something else gets marked, so it stays text. `empty` is what to write if there is none. */
function guard(piece: Piece, empty = '', deep = false): Piece {
  const heading = piece.type === 'heading';
  if (heading || piece.type === 'paragraph') {
    const none = heading ? NOTHING : empty;
    const line = near(piece.content);
    while (line.at(-1)?.type === 'hardBreak') line.pop();
    if (!line.length) return none ? { ...piece, content: [{ type: 'text', text: none }] } : piece;
    const text = line.map((c) => c.text ?? (c.type === 'hardBreak' ? '\n' : '\uFFFC')).join('');
    const places = [...text.matchAll(heading ? ENDS : STARTS)].map((found) => found.index + found[0].length).reverse();
    let end = 0;
    const content = line.map((c) => {
      const start = end;
      end += c.text?.length ?? 1;
      if (!c.text || c.marks?.some((m) => m.type === 'code')) return c;
      return { ...c, text: places.filter((at) => at >= start && at < end).reduce((all, at) => all.slice(0, at - start) + TEXT + all.slice(at - start), c.text) };
    });
    // Someone who starts with four spaces or more wants to see them.
    const far = deep ? undefined : /^ {4,}/.exec(piece.content?.[0].text ?? '')?.[0];
    return { ...piece, content: far ? [{ type: 'text', text: SPACE + far.slice(1) }, ...content] : content };
  }
  // In a table every line belongs to the row, whatever it starts with.
  if (!piece.content || piece.type === 'table') return piece;
  if (piece.type === 'listItem' || piece.type === 'taskItem') return { ...piece, content: piece.content.map((c, j) => guard(c, j ? '' : empty, true)) };
  const list = piece.type.endsWith('List');
  return {
    ...piece,
    // Lists numbered with letters are written with numbers, the only ones Markdown knows.
    ...(piece.type === 'orderedList' && { attrs: { ...piece.attrs, type: null } }),
    content: piece.content.map((c) => {
      // Inside another list an empty line has to say something, or it gets lost. So does one with something under it.
      const more = (c.content?.length ?? 0) > 1 || deep;
      return guard(c, list && more ? EMPTY : '', deep);
    }),
  };
}

export const toMarkdown = (doc: Doc) =>
  `# ${headingOf(doc)}\n\n${converter
    .serialize(guardMoney(guard(doc.body), MONEY))
    .replace(/^\s+|\n+$/g, '')
    .replace(/[\uE000-\uE002\uE004]| \uE003/g, (sign) => signs[sign])}\n`;

/** The signs a line can start with, also several, as in "> - [ ] ". */
export const SIGNS = /^(?:\s*(?:>|#{1,6}(?=\s|$)|(?:[-+*]|\d{1,9}[.)])(?:\s+\[[ xX]\])?(?=\s|$)|`{3,}|~{3,}|\$\$))+/;
