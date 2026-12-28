import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { useEditorState } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { fileIn } from '../library/files.ts';
import { to } from '../library/links.ts';
import { showPicture } from '../library/pictures.ts';
import { useMedia } from '../ui/hooks.ts';
import { Modal } from '../ui/Modal.tsx';
import { Popup } from '../ui/Popup.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { shared } from '../ui/shared.ts';
import { Big, Tray } from '../ui/Tray.tsx';
import { change, picking, replaceFile } from './blocks.ts';
import { BESIDE, isFilm, moveCrop, pullCrop, shapeCrop, SIZES, tidyCrop, WHOLE, type Crop, type Look } from './figure.ts';
import { Tool } from './Tool.tsx';

/** What you can do with a picture or a film: a bar above it on a computer, and a panel at the bottom of a phone. */

/** The places of the picture you are cropping and of the one you are describing. */
const cropping = shared<number | null>(null);
const describing = shared<number | null>(null);
export const describePicture = (pos: number) => describing.set(pos);

const lookAt = ({ state: { doc } }: Editor, pos: number | null) => {
  const node = pos === null || pos >= doc.content.size ? null : doc.nodeAt(pos);
  return node?.type.name === 'figure' ? (node.attrs as Look) : null;
};
/** The picture you selected, or the one whose caption you are writing. */
const pictureAt = ({ state: { selection } }: Editor) => {
  const whole = selection instanceof NodeSelection;
  const node = whole ? selection.node : selection.$from.parent;
  return node.type.name === 'figure' ? { ...(node.attrs as Look), pos: whole ? selection.from : selection.$from.before(), whole } : null;
};

type Size = keyof typeof SIZES;
type Side = 'left' | 'middle' | 'right';
const sizes: [Size, string][] = [
  ['s', 'Small'],
  ['m', 'Medium'],
  ['l', 'Large'],
];
const sides: [Side, string][] = [
  ['left', 'On the left, with text beside it'],
  ['middle', 'In the middle'],
  ['right', 'On the right, with text beside it'],
];
const SideIcon = ({ side }: { side: Side }) => (
  <svg className="i i16 side-i" viewBox="0 0 24 24" aria-hidden="true">
    <rect x={{ left: 3, middle: 7, right: 12 }[side]} y="6" width={side === 'middle' ? 10 : 9} height="8" rx="1.5" />
    <path d={{ left: 'M15 7h6M15 12h6M3 18h18', middle: 'M3 18h18M3 3h18', right: 'M3 7h6M3 12h6M3 18h18' }[side]} />
  </svg>
);

export function PictureTools({ editor, near, phone }: { editor: Editor; near: boolean; phone: boolean }) {
  const now = useEditorState({ editor, selector: ({ editor: e }) => (e.isEditable ? pictureAt(e) : null) });
  const busy = [cropping.use() !== null, picking.use()].some(Boolean);
  const touch = useMedia('(pointer: coarse)');
  // Tapping a picture doesn't move the keyboard to the text: that would bring up the one on the screen.
  const tapped = touch && now?.whole;
  // On a phone the panel is for a picture you tapped. While you write its caption, the keyboard is there.
  if (!now || busy || (phone ? !now.whole : !near && !tapped)) return <AnimatePresence />;

  const { pos } = now;
  const figure = () => (editor.isDestroyed ? null : (editor.view.nodeDOM(pos) as HTMLElement | null));
  const frame = () => figure()?.querySelector<HTMLElement>('.fig-b');
  const wide = now.wide ?? Math.round((100 * (frame()?.offsetWidth ?? 0)) / (figure()?.offsetWidth || 1));
  const size = (Object.keys(SIZES) as Size[]).find((s) => SIZES[s] === wide);
  const side: Side = (wide < 100 && now.side) || 'middle';
  const setSize = (next: Size) => change(editor, pos, { wide: SIZES[next] });
  const setSide = (next: Side) =>
    change(editor, pos, next === 'middle' ? { side: null } : { side: next, wide: wide > BESIDE ? SIZES.m : wide });
  const crop = () => cropping.set(pos);
  const missing = !frame()?.querySelector('img');
  const thing = isFilm(now) ? 'video' : 'picture';
  const id = fileIn({ type: 'figure', attrs: now });
  /** Its file is in the Recycle Bin, or gone. All that helps is another one. */
  const lost = !!frame()?.querySelector('.away');

  return (
    <AnimatePresence>
      {phone ? (
        <Tray
          key="tray"
          label={thing === 'video' ? 'Video' : 'Picture'}
          about={frame}
          onClose={() => editor.chain().setTextSelection(pos + 1).blur().run()}
        >
          {!lost && (
            <>
              <h3 className="lab">Size</h3>
              <Segmented
                label="Size"
                value={size ?? ''}
                options={[...sizes.map(([value, text]) => ({ value, text })), { value: 'full' as const, text: 'Full' }]}
                onPick={(next) => next && setSize(next)}
              />
              <h3 className="lab">Side</h3>
              <Segmented
                label="Side"
                value={side}
                options={sides.map(([value, name]) => ({ value, name, text: <SideIcon side={value} /> }))}
                onPick={setSide}
              />
            </>
          )}
          <div className="slabs">
            {!lost && thing === 'picture' && <Big icon="crop" text="Crop" off={missing} onClick={crop} />}
            <Big icon="replace" text="Replace" onClick={() => replaceFile(editor, pos)} />
            <Big icon="eye" text="Describe" onClick={() => describePicture(pos)} />
            {!lost && id && <Big icon="images" text="In Assets" onClick={() => (location.hash = to.asset(id))} />}
          </div>
        </Tray>
      ) : (
        <Popup
          key="bar"
          className="kit"
          role="toolbar"
          aria-label={thing === 'video' ? 'Video' : 'Picture'}
          side="above"
          // Clear of the corners.
          at={() => {
            const box = frame()?.getBoundingClientRect();
            return box && new DOMRect(box.x, box.y - 12, box.width, box.height + 24);
          }}
          onKeyDown={(e) => e.key === 'Escape' && editor.commands.focus()}
        >
          {!lost && (
            <>
              {sizes.map(([value, name]) => (
                <Tool key={value} label={name} on={size === value} onClick={() => setSize(value)}>
                  {name[0]}
                </Tool>
              ))}
              <Tool icon="move-horizontal" label="As wide as the text" on={size === 'full'} onClick={() => setSize('full')} />
              <span className="vsep" />
              {sides.map(([value, name]) => (
                <Tool key={value} label={name} on={side === value} onClick={() => setSide(value)}>
                  <SideIcon side={value} />
                </Tool>
              ))}
              <span className="vsep" />
            </>
          )}
          {!lost && thing === 'picture' && (
            <Tool icon="crop" label="Crop this picture" off={missing} onClick={crop}>
              Crop
            </Tool>
          )}
          <Tool icon="replace" label={`Replace it with another ${thing}`} onClick={() => replaceFile(editor, pos)}>
            Replace
          </Tool>
          <Tool icon="eye" label={`Describe this ${thing}`} onClick={() => describePicture(pos)}>
            Describe
          </Tool>
        </Popup>
      )}
    </AnimatePresence>
  );
}

// ---------- cropping ----------

/** Without a number, a shape is free. `was` is the shape of the whole picture. */
const SHAPES: { name: string; ratio?: number | 'was'; width: number; height: number }[] = [
  { name: 'Free', width: 17, height: 14 },
  { name: 'As it was', ratio: 'was', width: 18, height: 13 },
  { name: 'Square', ratio: 1, width: 14, height: 14 },
  { name: '4 : 3', ratio: 4 / 3, width: 17, height: 13 },
  { name: '16 : 9', ratio: 16 / 9, width: 20, height: 11 },
];
const corners: [name: string, across: 1 | -1, down: 1 | -1][] = [
  ['top left', -1, -1],
  ['top right', 1, -1],
  ['bottom left', -1, 1],
  ['bottom right', 1, 1],
];
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function Cropping({ editor, phone }: { editor: Editor; phone: boolean }) {
  const pos = cropping.use();
  const look = useEditorState({ editor, selector: ({ editor: e }) => lookAt(e, pos) });
  useEffect(() => () => cropping.set(null), []);
  // Another tab changed the document, and the picture is gone.
  useEffect(() => {
    if (pos !== null && !look) cropping.set(null);
  }, [pos, look]);
  if (pos === null || !look) return null;
  return <Cropper key={`${pos} ${look.src}`} editor={editor} pos={pos} look={look} phone={phone} />;
}

function Cropper({ editor, pos, look, phone }: { editor: Editor; pos: number; look: Look; phone: boolean }) {
  const [crop, setCrop] = useState(look.crop ?? WHOLE);
  const [shape, setShape] = useState(SHAPES[0]);
  const [url, setUrl] = useState('');
  /** The shape of the whole picture: its width divided by its height. */
  const [picture, setPicture] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const figure = editor.view.nodeDOM(pos) as HTMLElement;

  useEffect(() => void showPicture(look.src).then(setUrl), [look.src]);
  useEffect(() => {
    if (phone) return;
    figure.classList.add('cropping');
    frame.current?.focus({ preventScroll: true });
    return () => figure.classList.remove('cropping');
  }, [figure, phone]);

  const ratio = shape.ratio === 'was' ? picture : shape.ratio;
  const pick = (next: (typeof SHAPES)[number]) => {
    setShape(next);
    const wanted = next.ratio === 'was' ? picture : next.ratio;
    if (wanted) setCrop(shapeCrop(crop, wanted, picture));
  };
  const close = () => {
    cropping.set(null);
    if (!phone) editor.chain().setNodeSelection(pos).focus(undefined, { scrollIntoView: false }).run();
  };
  const done = () => {
    const next = tidyCrop(crop);
    if (String(next) !== String(look.crop)) change(editor, pos, { crop: next });
    close();
  };
  /** Moves the whole frame, or one of its corners. */
  const by = (from: Crop, x: number, y: number, corner?: [1 | -1, 1 | -1]) =>
    setCrop(corner ? pullCrop(from, corner, x, y, ratio && ratio / picture) : moveCrop(from, x, y));

  const drag = (corner?: [1 | -1, 1 | -1]) => (e: PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    const { width, height } = box.current!.getBoundingClientRect();
    el.onpointermove = (move) => by(crop, ((move.clientX - e.clientX) / width) * 100, ((move.clientY - e.clientY) / height) * 100, corner);
    el.onlostpointercapture = () => (el.onpointermove = null);
  };
  const keys = (corner?: [1 | -1, 1 | -1]) => (e: KeyboardEvent) => {
    const way = arrows[e.key];
    if (!way) return;
    e.preventDefault();
    e.stopPropagation();
    const step = e.shiftKey ? 10 : 1;
    by(crop, way[0] * step, way[1] * step, corner);
  };
  const [left, top, width, height] = crop;

  const area = (
    <div ref={box} className="cropper" style={{ '--a': picture } as React.CSSProperties}>
      {url && (
        <img
          src={url}
          alt=""
          draggable={false}
          onLoad={({ currentTarget: img }) => {
            flushSync(() => setPicture(img.naturalWidth / img.naturalHeight || 1));
            if (!phone) void figure.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }}
        />
      )}
      <div
        ref={frame}
        className="cut-o"
        role="group"
        tabIndex={0}
        aria-label="The part that stays. Move it with the arrow keys."
        style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
        onPointerDown={drag()}
        onKeyDown={keys()}
      >
        {corners.map(([name, across, down]) => (
          <button
            key={name}
            type="button"
            aria-label={`The corner at the ${name}. Move it with the arrow keys.`}
            onPointerDown={drag([across, down])}
            onKeyDown={keys([across, down])}
          />
        ))}
      </div>
    </div>
  );
  const shapes = SHAPES.map((s) => (
    <button key={s.name} type="button" className="btn" aria-pressed={s === shape} onClick={() => pick(s)}>
      <i style={{ width: s.width, height: s.height }} />
      {s.name}
    </button>
  ));
  const note = 'Zuno keeps the whole picture, so you can always bring back what you cut off.';

  if (phone)
    return (
      <Modal open onClose={close} label="Crop" className="screen">
        <header className="ph-bar">
          <button type="button" className="btn word" onClick={close}>
            Cancel
          </button>
          <div className="t1">
            <b>Crop</b>
          </div>
          <button type="button" className="btn word" onClick={done}>
            Done
          </button>
        </header>
        <div className="crop-p">
          {area}
          <p className="mut">{note}</p>
        </div>
        <div className="shapes" role="group" aria-label="Shape">
          {shapes}
        </div>
      </Modal>
    );
  return createPortal(
    <div
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
        else if (e.key === 'Enter' && !(e.target as Element).closest('.kit')) done();
      }}
    >
      {area}
      <div className="pop kit shapes">
        <div className="row" role="group" aria-label="Shape">
          {shapes}
        </div>
        <span className="grow" />
        <button type="button" className="btn outline" onClick={close}>
          Cancel
        </button>
        <button type="button" className="btn primary" onClick={done}>
          Crop
        </button>
      </div>
      <p className="note-p">{note}</p>
    </div>,
    figure.querySelector('.fig-b')!,
  );
}

// ---------- describing ----------

export function Describe({ editor, phone }: { editor: Editor; phone: boolean }) {
  const pos = describing.use();
  const look = lookAt(editor, pos);
  const title = `Describe this ${look && isFilm(look) ? 'video' : 'picture'}`;
  const close = () => describing.set(null);
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const alt = String(new FormData(e.currentTarget).get('alt')).trim();
    if (look && alt !== look.alt) change(editor, pos!, { alt });
    close();
  };
  /** The picture as it stands in the document. */
  const copy = (box: HTMLElement | null) => {
    const shown = pos !== null && (editor.view.nodeDOM(pos) as HTMLElement | null)?.querySelector('.fig-b');
    if (shown) box?.replaceChildren(shown.cloneNode(true));
  };
  return (
    <Modal open={!!look} onClose={close} label={title} className="dlg" sheet={phone}>
      <form onSubmit={save}>
        <h2>{title}</h2>
        <p className="mut dlg-t">For people who can’t see it. Say what matters in it.</p>
        <div className="thumb" ref={copy} />
        <textarea
          name="alt"
          className="area"
          rows={2}
          aria-label="Description"
          placeholder="What does it show?"
          defaultValue={look?.alt}
          maxLength={500}
          dir="auto"
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.form!.requestSubmit();
          }}
        />
        <div className="row dlg-b">
          <button type="button" className="btn outline" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
