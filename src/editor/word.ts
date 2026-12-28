import mammoth from 'mammoth';
import { count } from '../library/text.ts';
import { Refused } from './open.ts';

/**
 * Reading Word files. Mammoth turns one into HTML, and web.ts makes a document of that. Mammoth keeps to what the words are, not to how they
 * look, and says nothing about what it leaves out. So Zuno looks into the file itself for that, and for the few things Mammoth doesn't tell.
 */

const styles = [
  "p[style-name='Title'] => h1.title:fresh",
  "p[style-name='Subtitle'] => p.lead:fresh",
  "p[style-name='Quote'] => blockquote > p:fresh",
  "p[style-name='Intense Quote'] => blockquote > p:fresh",
  "p[style-name='Code'] => pre:separator('\\n')",
  "p[style-name='HTML Preformatted'] => pre:separator('\\n')",
  "p[style-name='caption'] => p.caption:fresh",
  "r[style-name='HTML Code'] => code",
  // Mammoth leaves out what is empty, but not a line.
  "br[type='page'] => hr.page:fresh",
  'u => u',
  'highlight => mark',
];

/** Around what Zuno wants to know about a paragraph, on its way through Mammoth. Nobody writes these signs: they have no letter. */
const [OPEN, CLOSE] = ['\uE010', '\uE011'];
const BREAK = '<div data-break="true"></div>';
const SIDES: Record<string, string> = { center: 'center', right: 'end', end: 'end' };

export async function fromWord(data: ArrayBuffer) {
  // Word puts a file with a password, and the files from before 2007, in a box of another kind.
  if (new DataView(data).getUint32(0) === 0xd0cf11e0)
    throw new Refused('has a password, or it is an older kind of Word file. In Word, save it as an ordinary .docx file first.');
  const inside = await xmlIn(data);
  const text = inside.get('word/document.xml')!;
  const marks = marksIn(text, inside.get('word/numbering.xml') ?? '');

  const pictures: Blob[] = [];
  const { value, messages } = await mammoth.convertToHtml(
    // One name for browsers, the other for Node, where the tests run.
    { arrayBuffer: data, buffer: data as unknown as Buffer },
    {
      styleMap: styles,
      includeEmbeddedStyleMap: false,
      transformDocument: (all) => noted(all, marks),
      convertImage: mammoth.images.imgElement(async (image) => {
        const file = new Blob([await image.readAsArrayBuffer()], { type: image.contentType });
        return { src: `new:${pictures.push(file) - 1}` };
      }),
    },
  );
  const html = value
    .replace(new RegExp(`<p>${OPEN}\\w*\\|line${CLOSE}</p>`, 'g'), '<hr />')
    .replace(new RegExp(`<(\\w+)([^<>]*)>${OPEN}(\\w*)\\|(\\w*)${CLOSE}`, 'g'), (_, tag, more, side, mark) =>
      tag === 'li' ? `<li${mark > 0 ? ` value="${mark}"` : ''}>` : `${mark === 'page' ? BREAK : ''}<${tag}${more}${side && ` style="text-align: ${side}"`}>`,
    )
    .replace(new RegExp(`${OPEN}[^${CLOSE}]*${CLOSE}`, 'g'), '')
    .replaceAll('<hr class="page" />', BREAK)
    // The notes at the foot of the pages: [1] in the text, and a list of them at the end.
    .replace(/<sup><a href="#(?:foot|end)note-\d+" id="[^"]*">(\[\d+\])<\/a><\/sup>/g, '$1')
    .replace(/ <a href="#(?:foot|end)note-ref-\d+">↑<\/a>/g, '')
    .replace(/<ol>(?=<li id="(?:foot|end)note-)/, '<hr />$&')
    .replace(/<li id="(?:foot|end)note-\d+">/g, '<li>');
  return { html, pictures, behind: [...lost(messages.filter((m) => m.type === 'error').length, 'picture'), ...leftIn(inside)] };
}

type Part = { type: string; children?: Part[]; alignment?: string; numbering?: { isOrdered: boolean } | null; value?: string };
/** Writes at the start of each paragraph on which side its lines stand, and what Mammoth doesn't tell about it. */
function noted(all: Part, marks: Mark[]) {
  let n = 0;
  const walk = (part: Part, note: boolean): Part => {
    const children = part.children?.map((c) => walk(c, note));
    if (part.type !== 'paragraph') return children ? { ...part, children } : part;
    const mark = marks[n++];
    const said = (mark === 'line' ? !children?.length : typeof mark !== 'number' || part.numbering?.isOrdered) ? mark : undefined;
    const side = SIDES[part.alignment ?? ''] ?? '';
    const here = note && (said === 'line' || (children?.length && (side || said)));
    return { ...part, children: here ? [{ type: 'text', value: `${OPEN}${side}|${said ?? ''}${CLOSE}` }, ...children!] : children };
  };
  walk(all, false);
  // Where Mammoth sees other paragraphs than there are in the file, Zuno can't tell which mark belongs to which.
  if (n !== marks.length) marks = [];
  n = 0;
  return walk(all, true);
}

// ---------- the file itself ----------

/** Far more than the text of any book. A small file can be made to unpack into so much that the browser stops. */
const MOST = 100_000_000;

/** The XML in a Word file, which is a ZIP file. The list of everything in that is at its end. */
export async function xmlIn(data: ArrayBuffer) {
  const at = new DataView(data);
  let end = data.byteLength - 22;
  while (at.getUint32(end, true) !== 0x06054b50) end--;
  const found = new Map<string, string>();
  let room = MOST;
  let row = at.getUint32(end + 16, true);
  for (let n = at.getUint16(end + 10, true); n; n--) {
    const [name, extra, note] = [28, 30, 32].map((i) => at.getUint16(row + i, true));
    const path = new TextDecoder().decode(new Uint8Array(data, row + 46, name));
    const [size, start] = [at.getUint32(row + 20, true), at.getUint32(row + 42, true)];
    const squeezed = at.getUint16(row + 10, true) > 0;
    row += 46 + name + extra + note;
    if (!path.endsWith('.xml')) continue;
    const packed = new Uint8Array(data, start + 30 + at.getUint16(start + 26, true) + at.getUint16(start + 28, true), size);
    const plain = new Blob([packed]).stream();
    const reader = (squeezed ? plain.pipeThrough(new DecompressionStream('deflate-raw')) : plain).getReader();
    const letters = new TextDecoder();
    let text = '';
    for (let next; !(next = await reader.read()).done; ) {
      if ((room -= next.value.length) < 0) throw new Refused('holds too much text for this browser.');
      text += letters.decode(next.value, { stream: true });
    }
    found.set(path, text);
  }
  return found;
}

const partsOf = (text: string, name: string) => text.match(new RegExp(`<${name}[ >][^]*?</${name}>`, 'g')) ?? [];
const valueOf = (text: string, name: string) => new RegExp(`<${name} [^>]*?w:val="([^"]*)"`).exec(text)?.[1];

/** Its number in a list, or that it starts on a new page, or that it is empty and only there for the line above or under it. */
type Mark = number | 'page' | 'line' | undefined;
/** What Mammoth doesn't tell about each paragraph. */
function marksIn(text: string, lists: string): Mark[] {
  /** Where the numbers of each kind of list start, at every depth */
  const kinds = new Map(
    partsOf(lists, 'w:abstractNum').map((kind) => [
      /w:abstractNumId="([^"]*)"/.exec(kind)?.[1],
      partsOf(kind, 'w:lvl').map((level) => Number(valueOf(level, 'w:start') ?? 1)),
    ]),
  );
  /** Each list with its kind, and where it starts again */
  const all = new Map(
    partsOf(lists, 'w:num').map((list) => [
      /w:numId="([^"]*)"/.exec(list)?.[1],
      {
        kind: valueOf(list, 'w:abstractNumId'),
        again: new Map(partsOf(list, 'w:lvlOverride').map((level) => [Number(/w:ilvl="([^"]*)"/.exec(level)?.[1]), valueOf(level, 'w:startOverride')])),
      },
    ]),
  );
  const now = new Map<string | undefined, number[]>();
  const begun = new Set<string>();
  const paragraphs = text
    // The same words once more, for older programs. Mammoth reads only one of the two.
    .replace(/<mc:Choice[ >][^]*?<\/mc:Choice>/g, '')
    .replace(/<w:p(?: [^>]*)?\/>/g, '</w:p>')
    .split('</w:p>')
    .slice(0, -1);
  return paragraphs.map((paragraph) => {
    const own = partsOf(paragraph, 'w:pPr').at(-1) ?? '';
    const page = /<w:pageBreakBefore(?! w:val="(?:0|false|off)")/.test(own);
    if (page) return 'page';
    if (/<w:pBdr>/.test(own) && !/<w:(?:t|drawing|pict)[ >]/.test(paragraph)) return 'line';
    const id = valueOf(own, 'w:numId');
    const list = all.get(id);
    if (!list) return;
    const depth = Number(valueOf(own, 'w:ilvl') ?? 0);
    const counts = now.get(list.kind) ?? [];
    now.set(list.kind, counts);
    const again = list.again.get(depth);
    if (again !== undefined && !begun.has(`${id} ${depth}`)) counts[depth] = Number(again) - 1;
    begun.add(`${id} ${depth}`);
    counts[depth] = (counts[depth] ?? (kinds.get(list.kind)?.[depth] ?? 1) - 1) + 1;
    // What stands deeper starts again.
    counts.length = depth + 1;
    return counts[depth];
  });
}

const lost = (n: number, thing: string) => (n ? [count(n, thing)] : []);
/** What there is in the file that can't come along, in words. The biggest losses come first. */
function leftIn(inside: Map<string, string>) {
  const text = inside.get('word/document.xml')!;
  const many = (sign: RegExp) => text.match(sign)?.length ?? 0;
  /** Whether the pages have words or a picture at their top or foot. A number alone doesn't count: Zuno has its own. */
  const has = (place: string) =>
    [...inside].some(([path, part]) => path.startsWith(`word/${place}`) && (part.includes('<a:blip') || /\p{L}/u.test(partsOf(part, 'w:t').join('').replace(/<[^>]*>/g, ''))));
  const looks = partsOf(inside.get('word/styles.xml') ?? '', 'w:style').filter((style) => text.includes(`w:val="${/w:styleId="([^"]*)"/.exec(style)?.[1]}"`));
  const coloured = /<w:color [^>]*w:val="(?!auto|000000)/.test(text + looks.join(''));
  return [
    ...lost(many(/<m:oMath[ >]/g), 'formula'),
    ...lost(many(/<a:graphicData [^>]*\/chart"/g), 'chart'),
    ...lost(many(/<a:graphicData [^>]*\/diagram"/g), 'diagram'),
    ...lost(partsOf(inside.get('word/comments.xml') ?? '', 'w:comment').length, 'comment'),
    ...(/<w:(ins|del|moveFrom) /.test(text) ? ['Suggested changes. The words are here as if all were accepted'] : []),
    coloured ? 'The font and its colours' : 'The font',
    ...(has('header') ? ['The header of each page'] : []),
    ...(has('footer') ? ['The footer of each page'] : []),
  ];
}
