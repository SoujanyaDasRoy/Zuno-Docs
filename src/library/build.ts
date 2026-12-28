import type { Piece } from './types.ts';

/** Short ways to write a document in code, for the samples and templates. */

type Inline = string | Piece;
const inline = (parts: Inline[]) =>
  parts.filter((p) => p !== '').map((p): Piece => (typeof p === 'string' ? { type: 'text', text: p } : p));

export const doc = (...content: Piece[]): Piece => ({ type: 'doc', content });
export const p = (...parts: Inline[]): Piece => ({ type: 'paragraph', content: inline(parts) });
export const lead = (...parts: Inline[]): Piece => ({ type: 'paragraph', attrs: { lead: true }, content: inline(parts) });
export const h = (...parts: Inline[]): Piece => ({ type: 'heading', attrs: { level: 2 }, content: inline(parts) });
export const quote = (...content: Piece[]): Piece => ({ type: 'blockquote', content });
export const br: Piece = { type: 'hardBreak' };

const items = (parts: Inline[], type: string) =>
  parts.map((part): Piece => ({ type, content: [typeof part === 'string' ? p(part) : part] }));
export const bullets = (...parts: Inline[]): Piece => ({ type: 'bulletList', content: items(parts, 'listItem') });
export const steps = (...parts: Inline[]): Piece => ({ type: 'orderedList', content: items(parts, 'listItem') });
/** A checklist. Start a line with "x " to tick it. */
export const todo = (...parts: Inline[][]): Piece => ({
  type: 'taskList',
  content: parts.map(([first, ...rest]) => {
    const done = typeof first === 'string' && first.startsWith('x ');
    return { type: 'taskItem', attrs: { checked: done }, content: [p(done ? first.slice(2) : first, ...rest)] };
  }),
});
export const table = (...rows: string[][]): Piece => ({
  type: 'table',
  content: rows.map((cells, r) => ({
    type: 'tableRow',
    content: cells.map((cell) => ({ type: r ? 'tableCell' : 'tableHeader', content: [p(cell)] })),
  })),
});
export const mark = (type: string, text: string, attrs?: Record<string, unknown>): Piece => ({
  type: 'text',
  text,
  marks: [{ type, attrs }],
});
