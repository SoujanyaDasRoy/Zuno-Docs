import temml from 'temml';
import { headingOf } from '../library/places.ts';
import { langOf, wayOf } from '../library/text.ts';
import type { Doc, Piece } from '../library/types.ts';
import { BESIDE, isFilm, some, sorted } from './figure.ts';
import { plainHeads, spots } from './heads.ts';
import { rules } from './markdown.ts';
import { amounts, list } from './open.ts';
import { titleOf } from './schema.ts';
import { sharesOf } from './tables.ts';
import { POINTS } from './words.ts';

/**
 * Writing a document for other programs. It starts as ordinary HTML. A web page is that with a style sheet around it, and Word gets what
 * docx makes of it. What only Zuno knows is noted in data-attributes, so a page that is opened here again looks the same.
 */

export type Kind = 'word' | 'pdf' | 'web' | 'markdown' | 'text';

// ---------- as a web page ----------

/** A picture the way it goes into a file: only the part that shows, as an address that holds all of it, and its size in pixels. */
export type Shot = { url: string; width: number; height: number };

const signs: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const safe = (text: string) => text.replace(/[&<>"]/g, (sign) => signs[sign]);
type Attributes = Record<string, string | number | boolean | null | undefined>;
/** An element. Attributes without a value are left out, and so is the end of one that never holds anything. */
const make = (name: string, attributes: Attributes = {}, inside?: string) => {
  const all = Object.entries(attributes).flatMap(([key, value]) => (value === true ? [key] : value || value === '' || value === 0 ? [`${key}="${safe(String(value))}"`] : []));
  return `<${[name, ...all].join(' ')}>${inside === undefined ? '' : `${inside}</${name}>`}`;
};
const styled = (looks: Attributes) =>
  Object.entries(looks)
    .flatMap(([key, value]) => (value ? [`${key}: ${value}`] : []))
    .join('; ') || undefined;

const textOf = (piece: Piece): string => piece.text ?? piece.content?.map(textOf).join('') ?? '';
const firstLine = (piece: Piece): string => (piece.content?.[0]?.content ? firstLine(piece.content[0]) : textOf(piece));

const TAGS: Record<string, string> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's', code: 'code', highlight: 'mark' };

type Way = {
  /** The width and the height that a page has for text, in pixels. With it, everything gets the size it has there. */
  paper?: [number, number];
  /** Colours code, as HTML. */
  paint?: (text: string, language: string) => string;
};
export function toHtml(body: Piece, shots: ReadonlyMap<Piece, Shot>, { paper, paint }: Way = {}): string {
  const heads = (body.content ?? []).filter((c) => c.type === 'heading' && textOf(c).trim());
  const listed = body.content?.some((c) => c.type === 'contents');
  /** Whether what holds this runs right to left. Then a line that doesn't has to say so. */
  let turned = false;
  const way = (text: string) => wayOf(text) ?? (turned ? 'ltr' : undefined);

  const math = (tex: string, displayMode: boolean) => {
    try {
      return temml.renderToString(tex, { displayMode, throwOnError: true });
    } catch {
      return make('code', {}, safe(tex));
    }
  };
  const look = (inside: string, { type, attrs }: NonNullable<Piece['marks']>[number]) => {
    const value = attrs?.value as string;
    if (TAGS[type]) return make(TAGS[type], {}, inside);
    if (type === 'link') return make('a', { href: String(attrs?.href) }, inside);
    if (type === 'comment') return inside;
    const size = type === 'points' && (paper ? `${value}pt` : `${+(Number(value) / POINTS).toFixed(3)}rem`);
    return make('span', { [`data-${type}`]: value, style: styled({ 'font-size': size }) }, inside);
  };
  const words = (piece: Piece): string => (piece.content ?? []).map(word).join('');
  const word = (piece: Piece): string => {
    const { type, attrs, marks = [] } = piece;
    const inside =
      type === 'hardBreak' ? '<br>'
      : type === 'docLink' ? safe(titleOf(String(attrs?.id)))
      : type === 'formula' ? make('span', { 'data-tex': String(attrs?.tex) }, math(String(attrs?.tex), false))
      : safe(piece.text ?? '');
    return marks.reduceRight(look, inside);
  };
  const line = (tag: string, piece: Piece, more: Attributes = {}) => {
    const { attrs = {} } = piece;
    const text = textOf(piece);
    const side = attrs.textAlign !== 'start' && (attrs.textAlign as string);
    return make(tag, { ...more, dir: way(text), lang: langOf(text), 'data-lines': attrs.lines as string, style: styled({ 'text-align': side }) }, words(piece));
  };

  const figure = (piece: Piece) => {
    const { alt, wide, side } = piece.attrs as { alt?: string; wide?: number; side?: 'left' | 'right' };
    const shot = shots.get(piece);
    const caption = words(piece);
    if (!shot) return make('p', { class: 'file' }, caption || safe(alt || (isFilm(piece.attrs!) ? 'A video' : 'A picture')));
    let { width, height } = shot;
    if (paper) {
      const shape = height / width;
      width = wide ? (paper[0] * wide) / 100 : Math.min(width, paper[0]);
      if (width * shape > paper[1]) width = paper[1] / shape;
      height = width * shape;
    }
    const beside = !!side && !!wide && wide <= BESIDE;
    // Word can't keep a caption with a picture that has words beside it.
    const float = beside && !(paper && caption) && side;
    const picture = make('img', {
      src: shot.url,
      alt: alt ?? '',
      width: Math.round(width),
      height: Math.round(height),
      style: styled(paper ? { float } : { width: wide && '100%' }),
    });
    const looks = paper ? { 'text-align': !float && side } : { width: wide && `${wide}%`, float };
    return make('figure', { 'data-wide': wide, 'data-side': side, style: styled(looks) }, picture + (caption && make('figcaption', { dir: way(textOf(piece)), lang: langOf(textOf(piece)) }, caption)));
  };

  /** Lists, quotes and tables run the way of their first line. */
  const holder = (tag: string, piece: Piece, more: Attributes, inside: () => string) => {
    const before = turned;
    const dir = way(firstLine(piece));
    turned = dir === 'rtl';
    const all = inside();
    turned = before;
    return make(tag, { ...more, dir }, all);
  };

  const table = (piece: Piece) => {
    const shares = sharesOf(rules.nodeFromJSON(piece));
    const columns = shares?.map((share) => make('col', { style: `width: ${paper ? `${Math.round((share * paper[0]) / 100)}px` : `${+share.toFixed(2)}%`}` }));
    const cell = ({ type, attrs = {}, content = [] }: Piece) => {
      const more = (n: unknown) => Number(n) > 1 && Number(n);
      return make(type === 'tableHeader' ? 'th' : 'td', { colspan: more(attrs.colspan), rowspan: more(attrs.rowspan), 'data-hue': attrs.hue as string }, content.map(block).join(''));
    };
    const rows = () => piece.content!.map((row) => make('tr', {}, row.content?.map(cell).join('') ?? '')).join('');
    return holder('table', piece, {}, () => (columns ? make('colgroup', {}, columns.join('')) : '') + rows());
  };

  const block = (piece: Piece): string => {
    const { type, attrs = {}, content = [] } = piece;
    const all = () => content.map(block).join('');
    switch (type) {
      case 'title':
        return line('h1', piece, { class: 'title' });
      case 'paragraph':
        return line('p', piece, { class: attrs.lead ? 'lead' : undefined });
      case 'heading':
        return line(`h${attrs.level === 3 ? 3 : 2}`, piece, { id: listed && heads.includes(piece) && `part-${heads.indexOf(piece) + 1}` });
      case 'blockquote':
        return holder('blockquote', piece, {}, all);
      case 'bulletList':
        return holder('ul', piece, {}, all);
      case 'orderedList':
        return holder('ol', piece, { start: Number(attrs.start ?? 1) !== 1 && Number(attrs.start), type: attrs.type as string }, all);
      case 'taskList':
        return holder('ul', piece, { 'data-type': 'taskList' }, all);
      case 'listItem':
        return holder('li', piece, {}, all);
      case 'taskItem': {
        const box = make('label', {}, make('input', { type: 'checkbox', disabled: true, checked: !!attrs.checked }));
        return holder('li', piece, { 'data-type': 'taskItem', 'data-checked': String(!!attrs.checked) }, () => box + make('div', {}, all()));
      }
      case 'codeBlock': {
        const language = attrs.language as string;
        return make('pre', {}, make('code', { class: language && `language-${language}` }, language && paint ? paint(textOf(piece), language) : words(piece)));
      }
      case 'horizontalRule':
        return '<hr>';
      case 'pageBreak':
        return make('div', { 'data-break': '', style: 'break-after: page' }, '');
      case 'equation':
        return make('div', { 'data-tex': String(attrs.tex) }, math(String(attrs.tex), true));
      case 'table':
        return table(piece);
      case 'figure':
        return figure(piece);
      case 'file':
        return make('p', { class: 'file' }, safe(String(attrs.name)));
      case 'contents': {
        const rows = heads.map((head, i) => make('li', { class: head.attrs?.level === 3 && 'deep' }, make('a', { href: `#part-${i + 1}`, dir: wayOf(textOf(head)), lang: langOf(textOf(head)) }, safe(textOf(head).trim()))));
        return make('nav', { 'data-contents': '' }, make('ul', {}, rows.join('')));
      }
      default:
        return all();
    }
  };
  // Word joins two tables in a row, unless something stands between them.
  return (body.content ?? []).map((piece, i, all) => (paper && piece.type === 'table' && all[i - 1]?.type === 'table' ? '<p></p>' : '') + block(piece)).join('');
}

const inks = { red: '#c4232a', orange: '#b84a05', gold: '#8a6500', green: '#007a46', blue: '#1259e6', violet: '#5f3ddb', pink: '#bd2790', grey: '#5f7268' };
const cells = {
  blue: ['#dce8ff', '#0b3c99'],
  orange: ['#ffe1c9', '#83400f'],
  violet: ['#e4defe', '#493695'],
  pink: ['#fcdaf2', '#8a236b'],
  yellow: ['#ffefb7', '#5f4d10'],
  green: ['#ccf7e5', '#005632'],
};
/** The colours of cells, for a style sheet. Always the light ones: what leaves Zuno has no theme. */
export const cellColours = Object.entries(cells).map(([id, [back, ink]]) => `[data-hue='${id}'] { background-color: ${back}; color: ${ink} }`).join('\n');
/** And those of words. */
export const colours = [...Object.entries(inks).map(([id, ink]) => `[data-ink='${id}'] { color: ${ink} }`), cellColours].join('\n');

/** The title as the first line of a text. In Zuno it is kept apart. */
export const titled = (doc: Doc): Piece => ({ type: 'doc', content: [{ type: 'title', content: [{ type: 'text', text: headingOf(doc) }] }, ...(doc.body.content ?? [])] });

/** A whole web page in one file. */
export const toPage = (title: string, html: string, css: string) => `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Zuno Docs">
<title>${safe(title)}</title>
<style>
${css}
</style>
</head>
<body>
${html}
</body>
</html>
`;

// ---------- as plain text ----------

/** Only the words, with an empty line between two paragraphs. */
export function toText(body: Piece): string {
  const words = (piece: Piece): string =>
    piece.text ?? (piece.type === 'hardBreak' ? '\n' : piece.type === 'formula' ? String(piece.attrs?.tex) : piece.type === 'docLink' ? titleOf(String(piece.attrs?.id)) : (piece.content ?? []).map(words).join(''));
  const all = (pieces: Piece[] = [], between = '\n\n') => pieces.map(block).filter((text) => text.trim()).join(between);
  /** What goes on under a line of a list starts below its first word. */
  const item = (sign: string, piece: Piece) => sign + all(piece.content, '\n').replaceAll('\n', `\n${' '.repeat(sign.length)}`);
  const block = (piece: Piece): string => {
    const { type, attrs = {}, content = [] } = piece;
    if (type === 'bulletList') return content.map((c) => item('- ', c)).join('\n');
    if (type === 'orderedList') return content.map((c, i) => item(`${Number(attrs.start ?? 1) + i}. `, c)).join('\n');
    if (type === 'taskList') return content.map((c) => item(c.attrs?.checked ? '[x] ' : '[ ] ', c)).join('\n');
    if (type === 'table') return content.map((row) => (row.content ?? []).map((cell) => all(cell.content, ' ').replaceAll('\n', ' ')).join('\t')).join('\n');
    if (type === 'blockquote') return all(content);
    if (type === 'file') return String(attrs.name);
    if (type === 'equation') return String(attrs.tex);
    return words(piece);
  };
  return `${all(body.content)}\n`;
}

// ---------- what comes along ----------

const lookNames = { ink: 'colours', hue: 'colours', points: 'sizes', font: 'fonts', weight: 'fonts', textAlign: 'alignment' };
/** What of a document gets into each kind of file, in words, and what stays behind. */
export function along(doc: Doc, kind: Kind, inside = 0): { comes: string[]; stays?: string } {
  const { body, comments, paper, heads = plainHeads, about, facts = [] } = doc;
  const many = amounts(body);
  const { files, others, films, pictures } = sorted(body);
  /** "the table" if there is one, "tables" if there are more */
  const the = (n: number, thing: string) => (n ? [n === 1 ? `the ${thing}` : `${thing}s`] : []);
  const things = (names: string[]) => names.flatMap((thing) => the(many.get(thing) ?? 0, thing));
  const say = (words: string[], otherwise = '') => (words.length ? list(words).replace(/^./, (c) => c.toUpperCase()) : otherwise);

  const looks = new Set<string>();
  const walk = ({ attrs, marks = [], content }: Piece) => {
    for (const [key, value] of [...Object.entries(attrs ?? {}), ...marks.map((m) => [m.type, true])]) if (value && value !== 'start') looks.add(lookNames[key as keyof typeof lookNames]);
    content?.forEach(walk);
  };
  walk(body);
  looks.delete(undefined!);
  const has = (row: readonly (keyof typeof heads.words)[]) => row.some((spot) => heads.words[spot]?.trim());
  const edges = [...(has(spots.top) ? ['the header'] : []), ...(has(spots.bottom) ? ['the footer'] : [])];
  const notes = [
    ...some(inside, 'page').map((n) => `${n} inside`),
    ...some(comments.filter((c) => !c.resolved).length, 'comment'),
    ...(about?.trim() ? ['the description'] : []),
    ...some(facts.filter((f) => f.value).length, 'fact').map((n) => `${n} of your own`),
  ];
  const left = [...some(films, 'video'), ...some(others, 'file')];
  const pick = (comes: string[], stays: string[]) => ({ comes: comes.filter(Boolean), stays: stays.length ? list(stays) : undefined });

  const blocks = ['heading', 'list', 'table', 'checklist'];
  const more = ['quote', 'code block', 'formula', 'link'];
  /** Pictures that stand on a website. A Markdown file says where. */
  const linked = files.filter((f) => /^https?:/i.test(String(f.attrs?.src))).length;
  const pack = [...the(pictures - linked, 'picture'), ...the(films, 'video'), ...the(others, 'file')];
  if (kind === 'word')
    return pick(
      [
        say([...things(blocks), ...the(pictures, 'picture'), ...things(more)], 'All the words'),
        say(['the paper size', ...edges, ...(heads.at ? ['the page numbers'] : [])]),
      ],
      [...left, ...(looks.has('fonts') ? ['Zuno’s fonts'] : []), ...notes],
    );
  if (kind === 'pdf') {
    const size = paper?.size ?? 'A4';
    return pick([`Sheets of ${size.startsWith('A') ? size : `${size} paper`}, just as you see them in Pages`, 'Your browser makes the PDF. Choose “Save as PDF” in its window'], notes);
  }
  if (kind === 'web')
    return pick(
      ['Everything you see in Canvas', pictures === 1 ? 'The picture is inside the file, so nothing can go missing' : pictures ? 'The pictures are inside the file, so nothing can go missing' : ''],
      [...left, ...edges, ...(heads.at ? ['page numbers'] : []), ...notes],
    );
  if (kind === 'markdown')
    return pick(
      [
        say(things([...blocks, ...more]), 'All the words'),
        pack.length ? `${say(pack)}, in a ZIP file together with the text` : '',
        linked ? `The address of ${linked === 1 ? 'the picture' : 'pictures that stand on a website'}` : '',
      ],
      [...['colours', 'sizes', 'fonts', 'alignment'].filter((look) => looks.has(look)), ...notes],
    );
  return pick(['Every word, in the right order'], [...the(pictures, 'picture'), ...left, ...['colours', 'sizes', 'fonts'].filter((look) => looks.has(look)), ...things(['link']), ...notes]);
}
