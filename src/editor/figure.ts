import { commands, decodeHtmlEntities, InputRule, Node, type Command } from '@tiptap/core';
import { NodeSelection, Selection } from '@tiptap/pm/state';
import { fileIn, kindOf, type Asset } from '../library/files.ts';
import { library, restoreFile, watch } from '../library/library.ts';
import { showPicture } from '../library/pictures.ts';
import { count } from '../library/text.ts';
import type { Piece } from '../library/types.ts';
import { stays } from '../library/when.ts';
import { clock } from '../ui/clock.ts';
import { svg } from '../ui/icons.ts';
import { after, hasLine, selected } from './lines.ts';
import { list } from './open.ts';

/** Pictures in a document: how wide they are, on which side they stand, and which part of them shows. The whole picture is always kept. */

/** The part of a picture that shows: where it starts from the left and the top, its width and its height. All in hundredths of the whole picture. */
export type Crop = [left: number, top: number, width: number, height: number];
export const WHOLE: Crop = [0, 0, 100, 100];
/** Nothing gets smaller than this, or you couldn't take hold of it any more. */
const SMALLEST = 5;
const within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export const moveCrop = ([left, top, width, height]: Crop, x: number, y: number): Crop => [
  within(left + x, 0, 100 - width),
  within(top + y, 0, 100 - height),
  width,
  height,
];

/**
 * Moves one corner. The one across from it stays where it is. A corner is 1 or -1 from left to right, and from top to bottom.
 * With a `shape` the frame keeps it: so many times as many hundredths wide as high.
 */
export function pullCrop([left, top, width, height]: Crop, [across, down]: [1 | -1, 1 | -1], x: number, y: number, shape?: number): Crop {
  // How far it can go from the corner that stays.
  const room = [across > 0 ? 100 - left : left + width, down > 0 ? 100 - top : top + height];
  let wide = within(width + across * x, SMALLEST, room[0]);
  let high = within(height + down * y, SMALLEST, room[1]);
  if (shape) {
    const by = [across * x, down * y * shape].sort((a, b) => Math.abs(b) - Math.abs(a))[0];
    wide = within(width + by, SMALLEST * Math.max(1, shape), Math.min(room[0], room[1] * shape));
    high = wide / shape;
  }
  return [across > 0 ? left : left + width - wide, down > 0 ? top : top + height - high, wide, high];
}

/** The largest frame of a shape that fits, around the middle of the one before. A shape is its width divided by its height. */
export function shapeCrop([left, top, width, height]: Crop, shape: number, picture: number): Crop {
  const ratio = shape / picture;
  const [wide, high] = ratio > 1 ? [100, 100 / ratio] : [100 * ratio, 100];
  return moveCrop([left + (width - wide) / 2, top + (height - high) / 2, wide, high], 0, 0);
}

/** How a crop is saved. The whole picture needs none. */
export const tidyCrop = (crop: Crop): Crop | null =>
  crop[2] > 99.9 && crop[3] > 99.9 ? null : (crop.map((n) => Math.round(n * 100) / 100) as Crop);

export function readCrop(said: string): Crop | null {
  const crop = said.split(',').map(Number);
  const [left, top, width, height] = crop;
  const fits = crop.length === 4 && left >= 0 && top >= 0 && width > 0 && height > 0 && left + width < 100.1 && top + height < 100.1;
  return fits ? tidyCrop(crop as Crop) : null;
}

/** The four widths on the bar, in hundredths of the width of the text. */
export const SIZES = { s: 34, m: 52, l: 76, full: 100 };
const NARROW = 10;
/** Wider than this, there is no room for words beside it. */
export const BESIDE = 70;
/** The new width of a picture when a corner is pulled `by` so much. One in the middle grows on both sides. */
export function pullWide(was: number, by: number, column: number, way: 1 | -1, middle: boolean) {
  const wide = Math.round(was + ((by * way) / column) * (middle ? 200 : 100));
  return within(Object.values(SIZES).find((size) => Math.abs(size - wide) < 2) ?? wide, NARROW, 100);
}

export type Look = { src: string; alt: string; wide: number | null; side: 'left' | 'right' | null; crop: Crop | null };

/** Something about a picture that is kept in the document. */
const kept = (name: string, read: (said: string) => unknown) => ({
  default: null,
  parseHTML: (el: HTMLElement) => read(el.dataset[name] ?? ''),
  renderHTML: (attrs: Record<string, unknown>) => (attrs[name] ? { [`data-${name}`]: String(attrs[name]) } : {}),
});

/**
 * To the library a picture is a line of text, its caption. What turns lines into headings, code or a list would turn a picture into one too, and
 * only its caption would be left. With this, a picture among them stays as it was.
 */
const sparing =
  <A extends unknown[]>(command: (...args: A) => Command) =>
  (...args: A): Command =>
  (props) => {
    const { tr } = props;
    if (!hasLine(tr)) return false;
    const pictures = selected(tr).filter(({ node }) => node.type.name === 'figure');
    const first = tr.steps.length;
    const done = command(...args)(props);
    for (const { node, pos } of pictures) {
      const at = tr.mapping.slice(first).map(pos);
      const now = tr.doc.nodeAt(at)!;
      if (now.type === node.type) continue;
      const selection = tr.selection.toJSON();
      const { size } = tr.doc.content;
      tr.replaceWith(at, at + now.nodeSize, node);
      // As the first thing in a list item, the picture gets an empty line above it.
      const moved = (was?: number) => (was! > at ? was! + tr.doc.content.size - size : was);
      tr.setSelection(Selection.fromJSON(tr.doc, { ...selection, anchor: moved(selection.anchor), head: moved(selection.head) }));
    }
    return done;
  };

/** For signs that turn the line you type them in into something else, such as "# ". In a caption they are only signs. */
export const notInCaptions = (rule: InputRule) =>
  new InputRule({
    ...rule,
    handler: (props) => (props.state.doc.resolve(props.range.from).parent.type.name === 'figure' ? null : rule.handler(props)),
  });

/** Words between square brackets in Markdown, and back. The library has only taken the backslashes before brackets away. */
export const bracketed = (words = '') => String(words).replace(/[\\[\]]/g, '\\$&').replace(/\s+/g, ' ');
export const unbracketed = (words = '') => words.replaceAll('\\\\', '\\');

/** Films use the same block as pictures. Which one it is, its file says. */
export function isFilm(attrs: Record<string, unknown>) {
  const file = library().files.get(fileIn({ type: 'figure', attrs }) ?? '');
  return !!file && kindOf(file) === 'video';
}

/** A film stands still until you press its button. From then on the browser's own buttons are there, until it ends, or you stop it and go on. */
function filmOf(url: string) {
  const film = document.createElement('div');
  film.className = 'film';
  film.innerHTML = `<video playsinline preload="metadata"></video><button type="button" class="playb" aria-label="Play" title="Play">${svg('play', 28)}</button><small class="num"></small>`;
  const video = film.querySelector('video')!;
  // The first picture of a film is often black.
  video.src = `${url}#t=0.5`;
  video.onloadedmetadata = () => {
    if (Number.isFinite(video.duration)) film.querySelector('small')!.textContent = clock(video.duration);
    // Most films have the shape of the glass. Filling it then hides a thin black line under them.
    if (Math.abs(video.videoWidth / video.videoHeight - 16 / 9) < 0.02) video.style.objectFit = 'cover';
  };
  const still = () => {
    if (video.paused) video.controls = false;
  };
  film.querySelector('button')!.onclick = () => {
    if (!video.played.length) video.currentTime = 0;
    video.controls = true;
    video.play().catch(() => {});
    video.focus();
  };
  video.onended = still;
  video.onblur = still;
  return film;
}

/** What stands in the place of a picture or a film that can't be shown: its name, why, and how to get it back if there is a way. */
function gapOf(name: string, file?: Asset) {
  const card = document.createElement('div');
  card.className = 'att away';
  card.innerHTML = `<span class="att-i" aria-hidden="true"><span class="wee">${svg(file && kindOf(file) === 'video' ? 'film' : 'image')}</span></span><span class="grow"><b class="cut" dir="auto"></b><small></small></span>`;
  card.querySelector('b')!.textContent = name;
  card.querySelector('small')!.textContent = file?.binned ? stays(file.binned) : 'Not on this device any more';
  if (!file?.binned) return card;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn outline sm';
  back.textContent = 'Put it back';
  back.onclick = () => restoreFile(file.id);
  card.append(back);
  return card;
}

const CORNERS = { a: 'top left', b: 'top right', c: 'bottom left', d: 'bottom right' };
/** What does something of its own when you press it. */
const BUTTONS = '.playb, .away .btn, video[controls]';

/** A picture or a film with a caption. `src` is a web address, or the name of a picture kept on this device. Without a width it has its own size, if that fits. */
export const Figure = Node.create({
  name: 'figure',
  group: 'block',
  content: 'text*',
  // A caption is plain words, which can have a comment.
  marks: 'comment',
  isolating: true,
  addAttributes: () => ({
    src: { default: '', rendered: false },
    alt: { default: '', rendered: false },
    wide: kept('wide', (said) => (Number(said) >= NARROW && Number(said) <= 100 ? Number(said) : null)),
    side: kept('side', (said) => (said === 'left' || said === 'right' ? said : null)),
    crop: kept('crop', readCrop),
  }),
  parseHTML: () => {
    const from = (img: HTMLElement | null) => {
      const src = img?.dataset.src ?? img?.getAttribute('src');
      return !!src && { src, alt: img!.getAttribute('alt') ?? '' };
    };
    return [
      { tag: 'figure', contentElement: 'figcaption', getAttrs: (el) => !!el.querySelector('figcaption') && from(el.querySelector('img')) },
      { tag: 'img', getAttrs: from },
    ];
  },
  // A browser can't fetch a picture kept on this device by its name, so the name goes where the browser won't look for it.
  renderHTML: ({ node, HTMLAttributes }) => [
    'figure',
    HTMLAttributes,
    ['img', { [/^picture:/.test(node.attrs.src) ? 'data-src' : 'src']: node.attrs.src, alt: node.attrs.alt }],
    ['figcaption', 0],
  ],
  addCommands: () => ({
    setNode: sparing(commands.setNode),
    clearNodes: sparing(commands.clearNodes),
    // Not a picture whose caption is empty.
    deleteCurrentNode: () => (props) => props.tr.selection.$anchor.parent.type.name !== 'figure' && commands.deleteCurrentNode()(props),
  }),
  addKeyboardShortcuts() {
    return {
      // From the caption to a new line under the picture.
      Enter: ({ editor }) => editor.state.selection.$from.parent.type === this.type && editor.chain().command(after).scrollIntoView().run(),
    };
  },
  addNodeView:
    () =>
    ({ node: first, view, getPos }) => {
      const dom = document.createElement('figure');
      dom.className = 'fig';
      // With text beside it, this part floats out of the figure, which has no height then. So the text starts where the picture does.
      const body = dom.appendChild(document.createElement('div'));
      body.className = 'fig-f';
      const frame = body.appendChild(document.createElement('div'));
      frame.className = 'fig-b';
      frame.contentEditable = 'false';
      // The corners to pull show while the picture is selected.
      frame.innerHTML = `<div class="glass"></div>${Object.entries(CORNERS)
        .map(([at, name]) => `<button type="button" class="nub ${at}" tabindex="-1" aria-label="Resize from the ${name}"></button>`)
        .join('')}`;
      const glass = frame.firstElementChild!;
      const caption = body.appendChild(document.createElement('figcaption'));
      const img = document.createElement('img');
      let node = first;
      /** What the glass shows, and the file that comes from. */
      let shown = '';
      let known: Asset | undefined;
      const fileOf = () => library().files.get(fileIn({ type: 'figure', attrs: node.attrs }) ?? '');

      /** Gives the picture its shape, which the browser only knows once the picture is there. */
      const fit = () => {
        if (!glass.contains(img)) return;
        const { wide, crop } = node.attrs as Look;
        const [left, top, width, height] = crop ?? WHOLE;
        const { naturalWidth, naturalHeight } = img;
        if (!naturalWidth || !naturalHeight) return;
        // The caption is as wide as the picture.
        for (const { style } of [frame, caption]) {
          style.setProperty('--a', String((naturalWidth * width) / (naturalHeight * height)));
          if (wide || frame.matches('.graph')) style.removeProperty('--natural');
          else style.setProperty('--natural', `${(naturalWidth * width) / 100}px`);
        }
        img.style.cssText = crop
          ? `position: absolute; max-width: none; left: ${(-100 * left) / width}%; top: ${(-100 * top) / height}%; width: ${1e4 / width}%; height: ${1e4 / height}%`
          : '';
      };
      img.onload = fit;
      /** Puts something else than a picture in the glass. */
      const put = (what: Element, shape = '') => {
        glass.replaceChildren(what);
        for (const { style } of [frame, caption]) {
          style.setProperty('--a', shape);
          style.removeProperty('--natural');
        }
      };

      const show = () => {
        const { src, alt, side } = node.attrs as Look;
        const file = (known = fileOf());
        const lost = src.startsWith('picture:') && (!file || !!file.binned);
        const wide = lost ? null : (node.attrs as Look).wide;
        img.alt = alt;
        caption.classList.toggle('bare', !node.content.size);
        body.style.width = wide ? `${wide}%` : '';
        const aside = !!side && !!wide && wide < 100;
        dom.classList.toggle('sized', !!wide);
        dom.dataset.side = aside ? side : '';
        // Text stands beside it if there is room for some words. On a phone that takes a small picture.
        dom.classList.toggle('beside', aside && wide <= BESIDE);
        dom.classList.toggle('slim', aside && wide <= 45);
        fit();
        const now = lost ? `${src} ${file?.binned}` : src;
        if (now !== shown) {
          shown = now;
          if (lost) frame.classList.remove('graph');
          if (lost) return put(gapOf(file?.name ?? (alt || 'A picture'), file));
          void showPicture(src).then((url) => {
            if (now !== shown) return;
            // A drawing has no background of its own, so it gets one.
            frame.classList.toggle('graph', url.endsWith('.svg'));
            if (!url) return put(gapOf(alt || 'A picture'));
            if (isFilm(node.attrs)) {
              put(filmOf(url), String(16 / 9));
              glass.querySelector('video')!.setAttribute('aria-label', img.alt);
              return;
            }
            img.src = url;
            glass.replaceChildren(img);
          });
        }
        glass.querySelector('video')?.setAttribute('aria-label', alt);
      };
      show();
      // Its file can go to the Recycle Bin and come back, here or in another tab.
      const stop = watch(() => fileOf() !== known && show());

      frame.addEventListener('mousedown', (e) => {
        const on = e.target as Element;
        if (!view.editable || on.closest(BUTTONS)) return;
        // A corner is pulled (below). Anywhere else, the press selects the picture, and then you can drag it to another place.
        if (on.matches('.nub')) return e.preventDefault();
        const pos = getPos();
        if (pos !== undefined) view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
      });
      frame.addEventListener('pointerdown', (e) => {
        const nub = e.target as HTMLElement;
        if (!nub.matches('.nub')) return;
        const { wide, side } = node.attrs as Look;
        const column = dom.getBoundingClientRect().width;
        const was = (frame.getBoundingClientRect().width / column) * 100;
        const way = nub.matches('.a, .c') ? -1 : 1;
        let now = wide;
        nub.setPointerCapture(e.pointerId);
        nub.onpointermove = (move) => {
          now = pullWide(was, move.clientX - e.clientX, column, way, !side || was > 99);
          body.style.width = `${now}%`;
          dom.classList.add('sized');
        };
        nub.onlostpointercapture = () => {
          nub.onpointermove = nub.onlostpointercapture = null;
          const pos = getPos();
          if (now !== wide && pos !== undefined) view.dispatch(view.state.tr.setNodeAttribute(pos, 'wide', now));
        };
      });

      return {
        dom,
        contentDOM: caption,
        update: (next) => {
          if (next.type !== node.type) return false;
          node = next;
          show();
          return true;
        },
        // The corners, the buttons, and the frame to crop with (Picture.tsx) take care of themselves.
        stopEvent: (e) => !!(e.target as Element).closest?.(`.nub, .cropping .fig-b, ${BUTTONS}`),
        ignoreMutation: (change) => change.type === 'attributes' || (change.type !== 'selection' && !caption.contains(change.target)),
        destroy: stop,
      };
    },
  markdownTokenName: 'image',
  parseMarkdown: (token) => ({
    type: 'figure',
    attrs: { src: token.href, alt: unbracketed(token.text) },
    content: token.title ? [{ type: 'text', text: decodeHtmlEntities(token.title) }] : [],
  }),
  renderMarkdown: (node, h) => {
    const caption = h.renderChildren(node.content ?? []).replaceAll('"', '\\"');
    return `![${bracketed(node.attrs?.alt)}](${node.attrs?.src}${caption && ` "${caption}"`})`;
  },
});

const filesOf = (piece: Piece): Piece[] => (piece.type === 'figure' || piece.type === 'file' ? [piece] : (piece.content ?? []).flatMap(filesOf));
export const some = (n: number, thing: string) => (n ? [count(n, thing)] : []);
/** The files in a text, and how many of them are pictures, videos and other files. */
export function sorted(body: Piece) {
  const files = filesOf(body);
  const others = files.filter((f) => f.type === 'file').length;
  const films = files.filter((f) => f.type === 'figure' && isFilm(f.attrs ?? {})).length;
  return { files, others, films, pictures: files.length - others - films };
}
/** What a text shows besides words, for the details of a document: "2 pictures and 1 file" */
export function shows(body: Piece) {
  const { pictures, films, others } = sorted(body);
  return list([...some(pictures, 'picture'), ...some(films, 'video'), ...some(others, 'file')]) || 'None';
}
