import { Document, Footer, Header, Packer, PageNumber, PageOrientation, Paragraph, Tab, TabStopType, TextRun } from 'docx';
import { htmlToContent } from 'docx/html';
import { nameOf } from '../library/places.ts';
import type { Doc, Heads, Piece } from '../library/types.ts';
import { CM, fit, plain, sizes } from '../ui/paper.ts';
import { plainHeads, roomy, spots } from './heads.ts';
import { colours, titled, toHtml, type Shot } from './write.ts';

/** Writing Word files. The words go in as HTML, and get Word's own styles for headings, quotes and lists, so people can go on working with them there. */

/** What the HTML says, for Word. Fonts are ones that come with it. */
const css = `
${colours}
p.file { color: #56665d }
blockquote, figure { margin: 0 }
figure { text-align: center; break-inside: avoid }
table { width: 100%; border-collapse: collapse }
td, th { padding: 4pt 7pt; border: 0.75pt solid #cfd8c9 }
th { background-color: #f0f4ea; text-align: start }
code, pre { font-family: Consolas }
[data-lines='tight'] { line-height: 1 }
[data-lines='wide'] { line-height: 1.6 }
[data-weight='bold'] { font-weight: bold }
[data-font='serif'] { font-family: Georgia }
[data-font='easy'] { font-family: Verdana }
[data-font='hand'] { font-family: 'Segoe Print' }
[data-font='mono'] { font-family: Consolas }
[data-font='urdu'] { font-family: 'Urdu Typesetting' }
[data-font='arab'] { font-family: 'Traditional Arabic' }
[data-font='hebr'] { font-family: David }
`;
const styleMap = { 'h1.title': 'Title', h2: 'Heading1', h3: 'Heading2', 'p.lead': 'Subtitle', 'blockquote p': 'Quote', figcaption: 'Caption', ':is(td, th) p': 'Cell', pre: 'HTMLPreformatted', ':not(pre) > code': 'HTMLCode' };

const font = { ascii: 'Calibri', hAnsi: 'Calibri', cs: 'Arial', eastAsia: 'Calibri' };
/** The next paragraph is an ordinary one again. */
const next = { basedOn: 'Normal', next: 'Normal', quickFormat: true };
const styles = {
  default: {
    document: { run: { font, size: 22 }, paragraph: { spacing: { after: 160, line: 276 } } },
    title: { run: { size: 48, bold: true, color: '00160D' }, paragraph: { spacing: { after: 160, line: 240 } } },
    heading1: { run: { size: 30, bold: true, color: '00160D' }, paragraph: { spacing: { before: 320, after: 100 }, keepNext: true } },
    heading2: { run: { size: 25, bold: true, color: '00160D' }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true } },
    listParagraph: { paragraph: { spacing: { after: 60 } } },
    hyperlink: { run: { color: '1259E6', underline: {} } },
  },
  paragraphStyles: [
    { id: 'Subtitle', name: 'Subtitle', ...next, run: { size: 26, color: '56665D' }, paragraph: { spacing: { after: 200 } } },
    { id: 'Quote', name: 'Quote', ...next, run: { color: '5F4D10' }, paragraph: { indent: { left: 340, right: 340 }, shading: { fill: 'FFF6D6' } } },
    { id: 'Caption', name: 'caption', ...next, run: { size: 19, color: '56665D' } },
    { id: 'Cell', name: 'Cell', basedOn: 'Normal', paragraph: { spacing: { after: 0 } } },
    { id: 'HTMLPreformatted', name: 'HTML Preformatted', ...next, run: { font: 'Consolas', size: 19 }, paragraph: { shading: { fill: 'F0F4EA' }, spacing: { line: 252 } } },
  ],
  characterStyles: [{ id: 'HTMLCode', name: 'HTML Code', basedOn: 'DefaultParagraphFont', run: { font: 'Consolas', size: 20 } }],
};

/** Centimetres in the unit Word counts in: the twentieth part of a point. */
const twips = (cm: number) => Math.round((cm / 2.54) * 1440);

/** What stands at the top or the foot of a page: at the start, in the middle and at the end of one line. Nothing if that is empty. */
function edge(heads: Heads, row: (typeof spots)['top' | 'bottom'], width: number, numbered = true) {
  const places = row.map((spot) => {
    const words = heads.words[spot]?.trim() ?? '';
    const { CURRENT, TOTAL_PAGES } = PageNumber;
    const number = numbered && heads.at === spot ? [[CURRENT], ['Page ', CURRENT], [CURRENT, ' of ', TOTAL_PAGES]][heads.look] : [];
    return [words, ...(words && number.length ? [', '] : []), ...number].filter(Boolean);
  });
  if (!places.flat().length) return;
  while (!places.at(-1)!.length) places.pop();
  return new Paragraph({
    tabStops: [
      { type: TabStopType.CENTER, position: twips(width / 2) },
      { type: TabStopType.RIGHT, position: twips(width) },
    ],
    children: [new TextRun({ size: 18, color: '56665D', children: places.flatMap((place, i) => [...(i ? [new Tab()] : []), ...place]) })],
  });
}

export async function toWord(doc: Doc, shots: ReadonlyMap<Piece, Shot>): Promise<Blob> {
  const heads = doc.heads ?? plainHeads;
  const paper = roomy(fit(doc.paper ?? plain), heads);
  const [short, long] = sizes[paper.size];
  const [wide, high] = paper.side ? [long, short] : [short, long];
  const width = wide - paper.left - paper.right;
  const area: [number, number] = [width * CM, (high - paper.top - paper.bottom) * CM];

  const edges = (row: (typeof spots)['top' | 'bottom'], Box: typeof Header | typeof Footer) => {
    const [all, first] = [edge(heads, row, width), edge(heads, row, width, false)];
    return { ...(all && { default: new Box({ children: [all] }) }), ...(all && heads.skip && { first: new Box({ children: first ? [first] : [] }) }) };
  };
  const file = new Document({
    title: nameOf(doc),
    creator: 'Zuno Docs',
    lastModifiedBy: 'Zuno Docs',
    styles,
    sections: [
      {
        properties: {
          titlePage: heads.skip && heads.at !== null,
          page: {
            size: { width: twips(short), height: twips(long), orientation: paper.side ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
            margin: {
              ...{ top: twips(paper.top), right: twips(paper.right), bottom: twips(paper.bottom), left: twips(paper.left) },
              // Their line stands in the middle of the margin.
              ...{ header: twips(Math.max(0, paper.top / 2 - 0.2)), footer: twips(Math.max(0, paper.bottom / 2 - 0.2)) },
            },
          },
        },
        headers: edges(spots.top, Header),
        footers: edges(spots.bottom, Footer),
        children: htmlToContent(toHtml(titled(doc), shots, { paper: area }), { stylesheet: css, styleMap, maxImageWidth: Math.floor(area[0]) }),
      },
    ],
  });
  return new Blob([await Packer.toArrayBuffer(file)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
