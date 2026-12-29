import type { Reading } from '../library/files.ts';
import { count } from '../library/text.ts';
import type { Piece } from '../library/types.ts';
import { shared } from '../ui/shared.ts';

/** Files that become documents. What understands Word, web pages and Markdown loads only when someone opens one. */

/** Why Zuno won't open a file, as the end of a sentence that starts with its name. */
export class Refused extends Error {}

// ---------- plain text ----------

/** The text in a file. A web page can say which letters it was saved with. Plain text can't, and then this stops rather than guess. */
export function decode(data: ArrayBuffer, web = false) {
  const [a, b] = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if ((a === 0xff && b === 0xfe) || (a === 0xfe && b === 0xff)) return new TextDecoder(a === 0xff ? 'utf-16le' : 'utf-16be').decode(data);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch (error) {
    if (!web) throw error;
    const start = new TextDecoder('latin1').decode(data.slice(0, 4000));
    return new TextDecoder(/<meta[^>]+charset=["']?([\w-]+)/i.exec(start)?.[1] ?? 'windows-1252').decode(data);
  }
}

/** Plain text as a document: an empty line starts a new paragraph. */
export const fromText = (text: string): Piece => ({
  type: 'doc',
  content: text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((part) => ({
      type: 'paragraph',
      content: part.split('\n').flatMap((line, i): Piece[] => [...(i ? [{ type: 'hardBreak' }] : []), ...(line ? [{ type: 'text', text: line }] : [])]),
    })),
});

// ---------- any of them ----------

/** What a file becomes. */
type Found = {
  title: string;
  body: Piece;
  /** The pictures from inside the file. The text calls them "new:0", "new:1" and so on. */
  pictures: Blob[];
  /** What couldn't come along, in words. */
  behind: string[];
};

/** Reads a file as a document. Nothing is kept yet. `name` is the title if the file has none. */
export async function read(file: Blob, name: string, as: Reading): Promise<Found> {
  if (file.size > 200_000_000) throw new Refused('is too big. Zuno opens files up to 200 MB.');
  const data = await file.arrayBuffer().catch(() => {
    throw new Refused('couldn’t be read. It may have been moved or changed.');
  });
  if (as === 'word') {
    const [{ fromWord }, { fromHtml }] = await part(Promise.all([import('./word.ts'), import('./web.ts')]));
    const { html, pictures, behind } = await fromWord(data);
    return { ...fromHtml(short(html), name), pictures, behind };
  }
  if (as === 'web') {
    const { fromHtml } = await part(import('./web.ts'));
    return { ...fromHtml(short(decode(data, true)), name), pictures: [] };
  }
  let text;
  try {
    text = decode(data);
  } catch {
    throw new Refused('isn’t saved as UTF-8, so Zuno can’t be sure of its letters. Save it again as UTF-8, then open it.');
  }
  if (as === 'text') return { title: name, body: fromText(short(text)), pictures: [], behind: [] };
  const { fromMarkdown } = await part(import('./markdown.ts'));
  const { rest, pictures } = await apart(text);
  const { title, body } = fromMarkdown(short(rest));
  return { title: title || name, body, pictures, behind: [] };
}

const part = <T>(loading: Promise<T>) =>
  loading.catch(() => {
    throw new Refused('can’t be opened right now, because a part of Zuno didn’t load. Check your connection, or load this page again.');
  });

/** The most text that stays quick to edit. Pictures don't count: they are kept apart. */
function short(text: string) {
  if (text.length > 5_000_000 && text.replace(/data:[^\s"')>]+/g, '').length > 5_000_000)
    throw new Refused('holds too much text for one document. Zuno opens up to 5 MB.');
  return text;
}

/**
 * Takes the pictures out of a Markdown text: a photo inside is a line of millions of letters, too long for the reader.
 * Finds both ways of writing one: ![name](data:…) and, as Google Docs does it, [name]: <data:…>
 */
async function apart(text: string) {
  const [start, ...parts] = text.split('data:image/');
  const pictures: Blob[] = [];
  let rest = start;
  for (const [i, next] of parts.entries()) {
    const named = /\[[^[\]]*\](?:\(|:\s*)<?$/.test(i ? parts[i - 1] : start);
    const [data] = /^[^\s)>]*/.exec(next)!;
    const file = named && (await fetch(`data:image/${data}`).then((answer) => answer.blob(), () => undefined));
    rest += file ? `new:${pictures.push(file) - 1}${next.slice(data.length)}` : `data:image/${next}`;
  }
  return { rest, pictures };
}

// ---------- the receipt ----------

/** What came along from a file and what didn't. The document made from it shows this until you close it. */
export type Slip = { file: string; name: string; as: 'word' | 'web'; at: number; came: ReturnType<typeof tally>; behind: string[] };
export const slips = shared<Record<string, Slip>>({});

const things: Record<string, string>[] = [
  { heading: 'heading', bulletList: 'list', orderedList: 'list', taskList: 'checklist' },
  { table: 'table' },
  { figure: 'picture', file: 'file' },
  { blockquote: 'quote', codeBlock: 'code block', equation: 'formula', formula: 'formula' },
];
const looks = { bold: 'bold', italic: 'italics', underline: 'underlines', strike: 'crossed-out words', highlight: 'highlights' };

/** How many of each thing there are in a text. */
export function amounts(body: Piece) {
  const many = new Map<string, number>();
  const add = (thing?: string) => thing && many.set(thing, (many.get(thing) ?? 0) + 1);
  const linkOf = (piece?: Piece) => piece?.marks?.find((m) => m.type === 'link')?.attrs?.href;
  const walk = (piece: Piece, i: number, all: Piece[], listed = false) => {
    const list = piece.type.endsWith('List');
    // A list inside another one is a part of it.
    if (!(list && listed)) for (const group of things) add(group[piece.type]);
    for (const { type } of piece.marks ?? []) add(looks[type as keyof typeof looks]);
    if (linkOf(piece) && linkOf(piece) !== linkOf(all[i - 1])) add('link');
    piece.content?.forEach((c, j, inside) => walk(c, j, inside, listed || list));
  };
  walk(body, 0, [body]);
  return many;
}

/** What there is in a text: how its words look, and the things among them. */
export function tally(body: Piece) {
  const many = amounts(body);
  const say = (thing: string) => {
    const n = many.get(thing);
    return n ? [n === 1 ? `a ${thing}` : count(n, thing)] : [];
  };
  return {
    looks: [...Object.values(looks).filter((look) => many.has(look)), ...say('link')],
    things: things.map((group) => [...new Set(Object.values(group))].flatMap(say)).filter((group) => group.length),
  };
}

/** "bold, italics and 3 links" */
export const list = (words: string[]) => new Intl.ListFormat('en-GB').format(words);

/** The same in lines for the receipt. A phone gets only two. */
export function lines({ looks: some, things: all }: ReturnType<typeof tally>, short = false) {
  const say = (words: string[]) => (words.length ? [list(words).replace(/^a (?=\w)/, '1 ').replace(/^./, (c) => c.toUpperCase())] : []);
  return short ? [...say(['all the words', ...some]), ...say(all.flat())] : ['All the words', ...all.flatMap(say), ...say(some)];
}
