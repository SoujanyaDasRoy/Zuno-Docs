import type { Piece } from './types.ts';

const seen = new WeakMap<Piece, string[]>();

/** The words of a document, one entry per paragraph, heading, list item or table cell. */
export function linesOf(body: Piece): string[] {
  const known = seen.get(body);
  if (known) return known;
  const lines: string[] = [];
  const walk = (piece: Piece) => {
    if (!piece.content) return;
    if (piece.content.some((c) => c.type === 'text'))
      lines.push(piece.content.map((c) => c.text ?? (c.type === 'hardBreak' ? ' ' : '')).join(''));
    else piece.content.forEach(walk);
  };
  walk(body);
  seen.set(body, lines);
  return lines;
}

/** How many words and characters a document has. Knows where words end in languages that put no spaces between them. */
export function sizesOf(body: Piece) {
  const lines = linesOf(body);
  let words = 0;
  for (const part of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(lines.join('\n'))) if (part.isWordLike) words++;
  return { words, characters: lines.reduce((n, line) => n + [...line].length, 0) };
}

/** "0 KB", "312 KB", "4.1 MB" */
export const sizeOf = (bytes: number) =>
  bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : bytes < 1e9 ? `${+(bytes / 1e6).toFixed(1)} MB` : `${+(bytes / 1e9).toFixed(1)} GB`;

/** "1 document", "3 documents" */
export const count = (n: number, thing: string) => `${n.toLocaleString()} ${thing}${n === 1 ? '' : 's'}`;

// Letters that Urdu uses and Arabic and Persian don't. Urdu readers expect the slanted Nastaliq style; Arabic readers don't.
const URDU = /[ٹڈڑںہھے]/;
/** The language of a piece of text, where that changes how it should look or sound. */
export const langOf = (text: string) => (URDU.test(text) ? 'ur' : undefined);

const RTL = /^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
/** Which way words run, by their first letter, as browsers tell it. For what leaves Zuno, where nothing else says it. */
export const wayOf = (text: string) => (RTL.test(text) ? 'rtl' : undefined);
