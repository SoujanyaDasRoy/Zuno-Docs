import { motion } from 'motion/react';
import { useId, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { langOf } from '../library/text.ts';
import type { Heads, Spot } from '../library/types.ts';
import { Icon } from '../ui/Icon.tsx';
import { first } from '../ui/Modal.tsx';
import { quick } from '../ui/motion.ts';
import { CM, ROOM, spanOf, type Paper } from '../ui/paper.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { numberAt, sayAt, spots } from './heads.ts';
import type { Sheet } from './pages.ts';

/** What lies behind and around the text in Pages: the sheets, what stands in their margins, and the ruler. */

/** How big the sheets and their margins are, for editor.css. */
export const edges = ({ width, height, top, right, bottom, left, apart }: Sheet) =>
  Object.fromEntries(
    Object.entries({ w: width, h: height, mt: top, mr: right, mb: bottom, ml: left, apart }).map(([name, size]) => [`--${name}`, `${size}px`]),
  ) as CSSProperties;

const rows = [
  ['top', spots.top],
  ['bottom', spots.bottom],
] as const;
const place = (spot: Spot) => `${spot[0] === 't' ? 'Top' : 'Bottom'}, ${['at the start', 'in the middle', 'at the end'][Number(spot[1])]}`;

type PapersProps = {
  heights: number[];
  heads: Heads;
  /** Set while someone writes in the margins. The words are the same on every page, so they can write on any of them. */
  writing?: {
    /** The page they were looking at. The keyboard goes through the boxes on this one. */
    page: number;
    onChange: (change: Partial<Heads>) => void;
    onDone: () => void;
  };
};
/** The sheets of paper behind the text, with what stands at the top and bottom of each. */
export const Papers = ({ heights, heads, writing }: PapersProps) => (
  <div className="papers" aria-hidden={!writing}>
    {heights.map((height, i) => {
      const page = i + 1;
      return (
        <motion.div
          key={i}
          className="paper"
          style={{ height }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={quick}
          onClick={(e) => e.target === e.currentTarget && writing?.onDone()}
        >
          {rows.map(([side, all]) => (
            <div key={side} className={`hf ${side}`}>
              {all.map((spot) => {
                const words = heads.words[spot] ?? '';
                const number = numberAt(heads, spot, page, heights.length);
                return writing ? (
                  <label key={spot} data-spot={spot}>
                    <input
                      aria-label={place(spot)}
                      placeholder={number ? '' : 'Write here'}
                      dir="auto"
                      lang={langOf(words)}
                      maxLength={120}
                      tabIndex={page === writing.page ? 0 : -1}
                      value={words}
                      onChange={(e) => writing.onChange({ words: { ...heads.words, [spot]: e.target.value } })}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && writing.onDone()}
                    />
                    {number && <span>{words.trim() ? `, ${number}` : number}</span>}
                  </label>
                ) : (
                  <span key={spot} dir="auto" lang={langOf(words)}>
                    {sayAt(heads, spot, page, heights.length)}
                  </span>
                );
              })}
            </div>
          ))}
        </motion.div>
      );
    })}
  </div>
);

type HeadsProps = { heads: Heads; onChange: (change: Partial<Heads>) => void; onDone: () => void };

/** The six places on a page. Pressing one puts the page number there, and pressing it again takes it away. */
const Six = ({ heads, onChange }: Omit<HeadsProps, 'onDone'>) => (
  <div className="six graph c-blue" role="group" aria-label="Where the page number goes">
    <div>
      {rows.map(([side, all]) => (
        <div key={side}>
          {all.map((spot) => (
            <button
              key={spot}
              type="button"
              aria-label={place(spot)}
              title={spot === heads.at ? 'Take the number away' : place(spot)}
              aria-pressed={spot === heads.at}
              onClick={() => onChange({ at: spot === heads.at ? null : spot })}
            >
              {spot === heads.at && 2}
            </button>
          ))}
        </div>
      ))}
    </div>
  </div>
);
const Skip = ({ heads, onChange }: Omit<HeadsProps, 'onDone'>) => (
  <label className="pair">
    Not on the first page
    <input type="checkbox" role="switch" className="switch" checked={heads.skip} onChange={(e) => onChange({ skip: e.target.checked })} />
  </label>
);

/** Beside the sheets while you write in their margins: where the page number goes, and how it looks. */
export function HeadsCard({ heads, onChange, onDone }: HeadsProps) {
  return (
    <motion.section className="pop card" aria-label="Header and footer" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={quick}>
      <h2>Header and footer</h2>
      <h3>Where the page number goes</h3>
      <Six heads={heads} onChange={onChange} />
      {heads.at ? (
        <>
          <h3>How it looks</h3>
          <Segmented
            label="How it looks"
            value={`${heads.look}`}
            onPick={(look) => onChange({ look: Number(look) as Heads['look'] })}
            options={[
              { value: '0', text: '2' },
              { value: '1', text: 'Page 2' },
              { value: '2', text: '2 of 5' },
            ]}
          />
          <Skip heads={heads} onChange={onChange} />
        </>
      ) : (
        <p className="empty">
          <Icon name="info" />
          The pages have no number now. Press a place to put it there.
        </p>
      )}
      <button type="button" className="btn primary" onClick={onDone}>
        Done
      </button>
    </motion.section>
  );
}

/** The same on a phone. Its sheets are too small to write on, so here are the top and the bottom of a page by themselves. */
export function HeadsSheet({ heads, pages, onChange, onDone }: HeadsProps & { pages: number }) {
  const id = useId();
  const second = (spot: Spot, look = heads.look) => numberAt({ ...heads, look, skip: false }, spot, 2, Math.max(2, pages));
  return (
    <>
      {/* It opens with the keyboard out of the way. */}
      <h2 tabIndex={-1} ref={first}>
        Header and footer
      </h2>
      <div className="ends graph c-blue">
        <div>
          {rows.map(([side, all]) => (
            <div key={side}>
              <h3>{side === 'top' ? 'Top' : 'Bottom'} of every page</h3>
              <div>
                {all.map((spot) => {
                  const words = heads.words[spot] ?? '';
                  const number = second(spot);
                  return (
                    <label key={spot}>
                      {/* The same words behind the box make it as tall as they are, and say where the number comes after them. */}
                      <span dir="auto" lang={langOf(words)} aria-hidden="true">
                        {words}
                        {words.trim() && number && <b>, {number}</b>}
                      </span>
                      <textarea
                        aria-label={place(spot)}
                        className={number ? 'numbered' : undefined}
                        placeholder={number || 'Write here'}
                        rows={1}
                        dir="auto"
                        lang={langOf(words)}
                        maxLength={120}
                        value={words}
                        onChange={(e) => onChange({ words: { ...heads.words, [spot]: e.target.value.replace(/\s*\n\s*/g, ' ') } })}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter') return;
                          e.preventDefault();
                          e.currentTarget.blur();
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <h3 className="lab">The page number</h3>
      <div className="halves">
        <Six heads={heads} onChange={onChange} />
        {heads.at ? (
          <div className="ways" role="radiogroup" aria-label="How it looks">
            {([0, 1, 2] as const).map((look) => (
              <label key={look}>
                <input type="radio" name={id} checked={look === heads.look} onChange={() => onChange({ look })} />
                {second(heads.at!, look)}
              </label>
            ))}
          </div>
        ) : (
          <p className="mut">The pages have no number now. Tap a place to put it there.</p>
        )}
      </div>
      {heads.at && <Skip heads={heads} onChange={onChange} />}
      <button type="button" className="btn primary full" onClick={onDone}>
        Done
      </button>
    </>
  );
}

const round = (cm: number) => Math.round(cm * 10) / 10;
type Side = 'left' | 'right';
/** Margins as they would be if you let go of the ruler now. */
export type Trial = { side: Side; paper: Paper };

/** Centimetres from the left edge of the text. Its two handles move the margins. */
export function Ruler({ paper, sheet, onTry, onDone }: { paper: Paper; sheet: Sheet; onTry: (trial: Trial | null) => void; onDone: (paper: Paper) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const trial = useRef<Paper | null>(null);
  const [span] = spanOf(paper);
  const marks = Array.from({ length: Math.floor(2 * span) }, (_, i) => i - 2 * Math.floor(paper.left)).filter((half) => {
    const x = sheet.left + (half * CM) / 2;
    return half && x > 4 && x < sheet.width - 4 && Math.abs(x - (sheet.width - sheet.right)) > 6;
  });

  const handle = (side: Side) => {
    const most = span - ROOM - paper[side === 'left' ? 'right' : 'left'];
    const put = (cm: number) => {
      trial.current = { ...paper, [side]: Math.max(0, Math.min(round(most), round(cm))) };
      onTry({ side, paper: trial.current });
    };
    const done = () => {
      if (trial.current) onDone(trial.current);
      trial.current = null;
      onTry(null);
    };
    const drag = (e: PointerEvent<HTMLButtonElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const { left, width } = box.current!.getBoundingClientRect();
      const cm = ((e.clientX - left) / width) * span;
      put(side === 'left' ? cm : span - cm);
    };
    const keys = (e: KeyboardEvent) => {
      const step = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key];
      if (!step) return;
      e.preventDefault();
      put(paper[side] + (side === 'left' ? step : -step));
    };
    return (
      <button
        type="button"
        className="knob"
        role="slider"
        aria-label={side === 'left' ? 'Left margin' : 'Right margin'}
        title={side === 'left' ? 'Left margin' : 'Right margin'}
        aria-valuemin={0}
        aria-valuemax={round(most)}
        aria-valuenow={round(paper[side])}
        aria-valuetext={`${round(paper[side])} centimetres`}
        style={{ left: side === 'left' ? sheet.left : sheet.width - sheet.right }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={drag}
        onPointerUp={done}
        onPointerCancel={() => {
          trial.current = null;
          onTry(null);
        }}
        onKeyDown={keys}
        onKeyUp={done}
        onBlur={done}
      >
        <svg viewBox="0 0 12 11" aria-hidden="true">
          <path d="M1.5 0h9A1.5 1.5 0 0 1 12 1.5v3.4L6 11 0 4.9V1.5A1.5 1.5 0 0 1 1.5 0z" />
        </svg>
      </button>
    );
  };

  return (
    <div ref={box} className="ruler">
      <svg viewBox={`0 0 ${sheet.width} 30`} aria-hidden="true">
        <rect
          x={sheet.left}
          y="7"
          width={sheet.width - sheet.left - sheet.right}
          height="16"
          rx="3"
          fill="var(--paper)"
          stroke="var(--border)"
        />
        {marks.map((half) => {
          const x = sheet.left + (half * CM) / 2;
          return half % 2 ? (
            <path key={half} d={`M${x} 13v4`} stroke="var(--control)" />
          ) : (
            <text key={half} x={x} y="18.5" textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">
              {Math.abs(half) / 2}
            </text>
          );
        })}
      </svg>
      {handle('left')}
      {handle('right')}
    </div>
  );
}

/** While you move a margin it lights up on the sheets, and says how wide it is. */
export const Edge = ({ side, paper }: Trial) => (
  <div className={`edge edge-${side}`} style={{ width: paper[side] * CM }}>
    <b className="num">{paper[side].toFixed(1)} cm</b>
  </div>
);
