import { leans } from '../library/files.ts';
import { asText, figuresIn, read, showPicture } from '../library/pictures.ts';
import { nameOf } from '../library/places.ts';
import { takeOne } from '../library/takeout.ts';
import type { Doc, Piece } from '../library/types.ts';
import { load, partsOf } from './code.ts';
import { isFilm, WHOLE, type Look } from './figure.ts';
import { toMarkdown } from './markdown.ts';
import pageStyle from './page.css?raw';
import wordStyle from './words.css?raw';
import { cellColours, safe, titled, toHtml, toPage, toText, type Kind, type Shot } from './write.ts';

/** Saving a document as a file: its pictures and fonts go inside, so it is complete wherever it ends up. */

/** The document as a file, and the ending that belongs to it. A PDF comes out of the print window. */
export async function fileOf(doc: Doc, kind: Exclude<Kind, 'pdf'>): Promise<{ file: Blob; end: string }> {
  if (kind === 'markdown') return takeOne(doc, toMarkdown);
  if (kind === 'text') return { file: new Blob([toText(titled(doc))], { type: 'text/plain' }), end: 'txt' };
  if (kind === 'web') return { file: await toWeb(doc), end: 'html' };
  // The largest part of all this loads only for people who want a Word file.
  const { toWord } = await import('./docx.ts');
  return { file: await toWord(doc, await shotsOf(doc.body, 'word')), end: 'docx' };
}

// ---------- pictures ----------

/** What Word can show as it is. */
const known = /^image\/(png|jpeg|gif|bmp)$/;
const MOST = 4000;

/** The pictures of a text the way they go into a file. With 'look' they are only for showing it here. */
export async function shotsOf(body: Piece, way: 'web' | 'word' | 'look') {
  const shots = new Map<Piece, Shot>();
  // One after the other: twenty large photos at once would fill the memory of a phone.
  for (const piece of figuresIn(body)) {
    const shot = !isFilm(piece.attrs!) && (await shotOf(piece.attrs as Look, way).catch(() => undefined));
    if (shot) shots.set(piece, shot);
  }
  return shots;
}

async function shotOf({ src, crop }: Look, way: 'web' | 'word' | 'look'): Promise<Shot | undefined> {
  const address = await showPicture(src);
  // Some websites show their pictures here, but don't hand them over. On a web page the address does. Word gets the name.
  const file = await read(address).catch(() => undefined);
  if (!address || (!file && way === 'word')) return;
  const img = new Image();
  const url = file ? URL.createObjectURL(file) : address;
  try {
    await new Promise((ok, fail) => {
      img.onload = ok;
      img.onerror = fail;
      img.src = url;
    });
    const [wide, high] = [img.naturalWidth || 300, img.naturalHeight || 150];
    const [left, top, across, down] = crop ?? WHOLE;
    const [width, height] = [(wide * across) / 100, (high * down) / 100];
    if (!file) return { url: address, width: wide, height: high };
    if (!crop && !(way === 'word' && (!known.test(file.type) || (await leans(file))))) return { url: way === 'look' ? address : await asText(file), width, height };

    const canvas = document.createElement('canvas');
    // A drawing is sharp at any size, so it gets a large one.
    const size = Math.max(width, height);
    const share = file.type === 'image/svg+xml' ? 2000 / size : Math.min(1, (way === 'look' ? 800 : MOST) / size);
    canvas.width = Math.max(1, Math.round(width * share));
    canvas.height = Math.max(1, Math.round(height * share));
    const pen = canvas.getContext('2d')!;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(img, (wide * left) / 100, (high * top) / 100, width, height, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92), width, height };
  } finally {
    if (file) URL.revokeObjectURL(url);
  }
}

// ---------- the web page ----------

const paint = (text: string, language: string) => {
  let at = 0;
  let html = '';
  for (const { from, to, kind } of partsOf(text, language)) {
    html += `${safe(text.slice(at, from))}<span class="${safe(kind)}">${safe(text.slice(from, to))}</span>`;
    at = to;
  }
  return html + safe(text.slice(at));
};
const has = (piece: Piece, test: (piece: Piece) => unknown): boolean => !!test(piece) || !!piece.content?.some((c) => has(c, test));

async function toWeb(doc: Doc) {
  const { body } = doc;
  if (has(body, (p) => p.type === 'codeBlock' && p.attrs?.language)) await load().catch(console.error);
  const shots = [...(await shotsOf(body, 'web'))];
  const marked = new Map(shots.map(([piece, shot], i) => [piece, { ...shot, url: `shot:${i}` }]));
  const html = toHtml(titled(doc), marked, { paint });
  // What draws equations has a few styles of its own. Its font is among those of the app.
  const math = html.includes('<math') ? (await import('temml/dist/Temml-Local.css?raw')).default.replace(/@font-face \{[^}]*\}/, '') : '';
  const css = [pageStyle, wordStyle, cellColours, math].join('\n');
  const page = toPage(nameOf(doc), html, `${await fontsIn(toPage('', html.replace(/ src="shot:\d+"/g, ''), css))}\n${css}`);
  // The pictures go in last. Together they can be longer than one text may be.
  const parts = page.split(/(?<= src=")shot:(\d+)(?=")/);
  return new Blob(parts.map((part, i) => (i % 2 ? shots[Number(part)][1].url : part)), { type: 'text/html' });
}

/** The fonts a page needs, as rules that hold them. A browser only gets the ones it comes across, so a page that nobody sees shows which. */
async function fontsIn(page: string) {
  const rules = [...document.styleSheets].flatMap((sheet) => {
    try {
      const from = sheet.href ?? document.baseURI;
      return [...sheet.cssRules].flatMap((rule) =>
        rule instanceof CSSFontFaceRule ? [rule.cssText.replace(/url\("?([^")]+)"?\)/g, (_, url) => `url("${new URL(url, from)}")`)] : [],
      );
    } catch {
      // A browser extension can add a style sheet that nobody else may read.
      return [];
    }
  });
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position: fixed; right: 100%; width: 1000px; height: 1000px; visibility: hidden';
  frame.inert = true;
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.srcdoc = page.replace('<style>', `<style>${rules.join('')}`);
  try {
    await new Promise((go) => {
      frame.onload = go;
      document.body.append(frame);
    });
    const { body, fonts } = frame.contentDocument!;
    const rest = async () => {
      // A letter that the first font doesn't have asks for another one.
      do await fonts.ready;
      while (body.offsetHeight && fonts.status === 'loading');
    };
    await Promise.race([body.offsetHeight && rest(), new Promise((go) => setTimeout(go, 8000))]);
    // The browser lists them in the order of the rules.
    const faces = [...fonts].map(async (face, i) => {
      if (face.status !== 'loaded') return '';
      const url = /url\("([^"]+)"\)/.exec(rules[i])![1];
      return read(url).then(asText).then((data) => rules[i].replace(url, data), () => '');
    });
    return (await Promise.all(faces)).filter(Boolean).join('\n');
  } finally {
    frame.remove();
  }
}
