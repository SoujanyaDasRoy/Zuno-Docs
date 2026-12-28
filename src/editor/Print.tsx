import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { nameOf } from '../library/library.ts';
import type { Doc } from '../library/types.ts';
import { fit, plain, spanOf } from '../ui/paper.ts';
import { toast } from '../ui/Toast.tsx';
import { plainHeads, roomy } from './heads.ts';
import { above, bodyOf, dotZoom, floats, Pages, ruler, sheetOf, showPages, type Sheet } from './pages.ts';
import { edges, Papers } from './Sheets.tsx';
import { show } from './show.tsx';
import { Details, Title } from './Top.tsx';

/**
 * Printing. Browsers cut a page wherever it happens to end, so Zuno does it first: it lays the document out once more, out of sight and
 * always light, with the same page maker as Pages. Each page is then copied onto a sheet of its own, and the browser prints those.
 */

/** `name` is what the PDF is called. Without it, that is the name of the document. */
type Props = { doc: Doc; hue: string; name?: string };

/** Listens for Ctrl+P while a document is open, and prints once for every time `prints` goes up. */
export function Printer({ prints, onPrint, ...props }: Props & { prints: number; onPrint: () => void }) {
  const print = useRef(onPrint);
  print.current = onPrint;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'p') return;
      e.preventDefault();
      print.current();
    };
    // Paper is white, whatever the theme. This also helps people who print from the menu of their browser.
    const page = document.documentElement.classList;
    let dark = false;
    const before = () => {
      dark ||= page.contains('dark');
      page.remove('dark');
    };
    const after = () => {
      if (dark) page.add('dark');
      dark = false;
    };
    addEventListener('keydown', key);
    addEventListener('beforeprint', before);
    addEventListener('afterprint', after);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('beforeprint', before);
      removeEventListener('afterprint', after);
      after();
    };
  }, []);
  return prints > 0 && <Copy key={prints} {...props} />;
}

function Copy({ doc, hue, name }: Props) {
  const [paper] = useState(() => fit(doc.paper ?? plain));
  const heads = doc.heads ?? plainHeads;
  const [sheet] = useState(() => sheetOf(roomy(paper, heads)));
  const [heights, setHeights] = useState<number[]>([]);
  const [open, setOpen] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const editor = useEditor({
    extensions: [...show, Pages.configure({ onPages: setHeights })],
    content: doc.body,
    editable: false,
    textDirection: 'auto',
    immediatelyRender: false,
    editorProps: { attributes: { class: 'type' } },
  });

  useEffect(() => {
    if (!editor) return;
    showPages(editor, sheet);
    const root = box.current!;
    const wait = setTimeout(() => toast('Zuno is getting your pages ready.'), 800);
    const { title } = document;
    const done = () => {
      document.title = title;
      setOpen(false);
    };
    let gone = false;
    void settled(root).then(async () => {
      if (gone) return;
      stills(root);
      root.querySelector('.leaves')!.replaceChildren(...cut(root, sheet));
      await loaded(root);
      clearTimeout(wait);
      if (gone) return;
      // Browsers suggest the name of the page for the PDF.
      document.title = name || nameOf(doc);
      addEventListener('afterprint', done, { once: true });
      print();
    });
    return () => {
      gone = true;
      clearTimeout(wait);
      removeEventListener('afterprint', done);
    };
  }, [editor]);

  const [width, height] = spanOf(paper);
  if (!open) return null;
  return createPortal(
    <div ref={box} className={`edit pages print light c-${hue}`} style={{ ...edges(sheet), '--dot': dotZoom() } as CSSProperties} inert aria-hidden="true">
      <style>{`@page { size: ${width}cm ${height}cm; margin: 0 }`}</style>
      <div className="desk">
        <div className="col">
          <Papers heights={heights} heads={heads} />
          <article className="sheet">
            <Title doc={doc} editor={null} onChange={() => {}} />
            <Details doc={doc} />
            <div className="words">
              <EditorContent editor={editor} />
            </div>
          </article>
        </div>
      </div>
      <div className="leaves" />
    </div>,
    document.body,
  );
}

const frame = () => new Promise(requestAnimationFrame);
/** Waits for the pictures, but not forever: one from a website that doesn't answer mustn't stop the printer. */
const loaded = (root: Element) =>
  Promise.race([
    Promise.all([
      ...[...root.querySelectorAll('img')].map((img) => img.decode().catch(() => {})),
      ...[...root.querySelectorAll('video')].map((film) => film.readyState > 1 || new Promise((go) => (film.onloadeddata = film.onerror = go))),
    ]),
    new Promise((go) => setTimeout(go, 8000)),
  ]);

/** Paper can't play a film, so the picture it stands still at is printed. */
function stills(root: Element) {
  for (const film of root.querySelectorAll('video')) {
    if (film.readyState < 2) continue;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [film.videoWidth, film.videoHeight];
    canvas.getContext('2d')!.drawImage(film, 0, 0);
    const img = new Image();
    img.src = canvas.toDataURL('image/jpeg', 0.9);
    img.style.objectFit = film.style.objectFit;
    film.replaceWith(img);
  }
}

/** Waits until every font and picture is there and the pages have stopped changing. */
async function settled(root: Element) {
  const page = root.querySelector<HTMLElement>('.sheet')!;
  await frame();
  // Pictures and equations come a moment later.
  while ([...root.querySelectorAll('.glass, .eq')].some((box) => !box.hasChildNodes())) await frame();
  await loaded(root);
  await document.fonts.ready;
  for (let last = ''; ; ) {
    await frame();
    await frame();
    await frame();
    const now = `${page.style.cssText} ${page.offsetHeight} ${root.querySelectorAll('.paper').length}`;
    if (now === last) return;
    last = now;
  }
}

/** Copies whatever stands on each page onto a sheet of its own. */
function cut(root: Element, sheet: Sheet): HTMLElement[] {
  const page = root.querySelector<HTMLElement>('.sheet')!;
  const text = page.querySelector<HTMLElement>('.type')!;
  const { y: at } = ruler(page);
  const blocks = ([...text.children] as HTMLElement[]).map((el) => {
    const body = bodyOf(el);
    const { top, bottom } = body.getBoundingClientRect();
    return { el, top: at(top), bottom: at(bottom), beside: floats(body) };
  });
  return [...root.querySelectorAll<HTMLElement>('.paper')].flatMap((paper, n) => {
    const { top: edge, bottom: end } = paper.getBoundingClientRect();
    const start = at(edge);
    // Where the words of this page begin and end. Something too tall for one page goes on on more sheets of paper.
    const last = at(end) - sheet.bottom;
    const parts = [start + sheet.top];
    const room = sheet.height - sheet.top - sheet.bottom;
    if (last - parts[0] > room + 2) {
      const lines = blocks.filter((block) => block.bottom > start && block.top < last).flatMap(({ el }) => linesOf(el, at));
      for (let y = parts[0]; last - y > room + 2; parts.push(y)) y = above(lines, y + room, y);
    }
    return parts.map((y, part) => {
      const to = parts[part + 1] ?? last;
      const leaf = document.createElement('div');
      leaf.className = 'leaf';
      const copy = leaf.appendChild(page.cloneNode(false)) as HTMLElement;
      if (parts.length > 1) copy.style.clipPath = `inset(${sheet.top}px 0 calc(100% - ${sheet.top + to - y}px))`;
      const top = !n && !part;
      if (top) for (const el of page.children) if (!el.contains(text)) copy.append(el.cloneNode(true));
      let first = blocks.findIndex((block) => block.bottom > y && block.top < to);
      if (first >= 0) {
        // Words beside a picture need it there too, or they would spread out.
        for (let i = 0; i < first; i++) if (blocks[i].beside && blocks[i].bottom > blocks[first].top) first = i;
        const words = copy.appendChild(document.createElement('div'));
        words.className = 'words';
        const type = words.appendChild(text.cloneNode(false)) as HTMLElement;
        for (const { el } of blocks.slice(first).filter((block) => block.top < to)) type.append(el.cloneNode(true));
        if (!top) {
          words.style.marginTop = `${blocks[first].top - y}px`;
          // The first block starts at the top, and so does the text beside it if it is a picture.
          for (const [i, el] of ([...type.children] as HTMLElement[]).entries()) {
            el.style.marginTop = `${blocks[first + i].top - blocks[first].top}px`;
            if (!blocks[first + i].beside) break;
          }
        }
      }
      if (!part) for (const el of paper.children) leaf.append(el.cloneNode(true));
      return leaf;
    });
  });
}

/** Every line of words in a block, and every picture. */
function linesOf(el: Element, at: (screen: number) => number) {
  const range = document.createRange();
  range.selectNodeContents(el);
  return [...range.getClientRects()].map(({ top, bottom }) => ({ top: at(top), bottom: at(bottom) })).filter(({ top, bottom }) => bottom - top < 200);
}
