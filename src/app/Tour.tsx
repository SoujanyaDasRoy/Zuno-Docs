import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createDoc, eraseDoc, library, settle, useLibrary } from '../library/library.ts';
import { docIn, to } from '../library/links.ts';
import { me } from '../library/people.ts';
import { covered, usePhone, useStored } from '../ui/hooks.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { capsOf, keysOf } from '../ui/keys.ts';
import { spring } from '../ui/motion.ts';
import { shared } from '../ui/shared.ts';
import { go, leave } from './route.ts';
import { beside, untouchedPage, type Spot } from './tour.ts';
import { Walker } from '../ui/Walker.tsx';

const again = shared(false);
/** Starts the tour once more. */
export const showAround = () => again.set(true);

type Stop = {
  title: string;
  text: string;
  hue: string;
  /** Which part of Zuno opens for it: the first screen, a new page, or the room your documents take. */
  in?: 'home' | 'page' | 'data';
  /** What it points at. */
  at?: string;
  next: string;
  art: ReactNode;
};

const Line = ({ icon, hue, children }: { icon: IconName; hue: string; children: string }) => (
  <span className="t-row">
    <span className={`t-mark c-${hue}`}>
      <Icon name={icon} size={14} />
    </span>
    {children}
  </span>
);

const stops: Stop[] = [
  {
    title: 'Hi',
    text: 'Zuno is ready. Want a quick look around? It takes five short stops.',
    hue: 'lime',
    next: 'Show me around',
    art: <span className="t-hi">Hello!</span>,
  },
  {
    title: 'Start a page',
    text: 'This button gives you a new, empty page. Use it for letters, notes, plans, anything.',
    hue: 'lime',
    in: 'home',
    at: '[aria-label="New document"]',
    next: 'Open one',
    art: (
      <span className="t-card">
        <span className="t-caret" />
        <i />
        <i />
        <i />
      </span>
    ),
  },
  {
    title: 'Type / to add things',
    text: 'On an empty line, type / and pick one. Tables, pictures, checklists, maths and more. Try it here if you like.',
    hue: 'violet',
    in: 'page',
    at: '.ProseMirror > p',
    next: 'Next',
    art: (
      <>
        <span className="t-key">/</span>
        <span className="t-card">
          <Line icon="table" hue="blue">
            Table
          </Line>
          <Line icon="image" hue="pink">
            Picture
          </Line>
          <Line icon="list-todo" hue="green">
            Checklist
          </Line>
        </span>
      </>
    ),
  },
  {
    title: 'See it two ways',
    text: 'Canvas is one long page. Pages shows sheets of paper, ready to print. Your words stay the same, so switch whenever you like.',
    hue: 'orange',
    in: 'page',
    at: '[aria-label="Document view"]',
    next: 'Next',
    art: (
      <>
        <span className="t-sheet long" />
        <Icon name="move-horizontal" size={20} />
        <span className="t-sheet" />
        <span className="t-sheet" />
      </>
    ),
  },
  {
    title: 'Find any word',
    text: 'Search looks through everything you have written, not only the titles.',
    hue: 'yellow',
    in: 'home',
    at: '.find .input, .ph-find, .rail [aria-label="Search"]',
    next: 'Next',
    art: (
      <span className="t-card">
        <Line icon="search" hue="yellow">
          road
        </Line>
        <span>
          Summer <mark>road</mark> trip
        </span>
      </span>
    ),
  },
  {
    title: 'Your documents live here',
    text: 'They stay in this browser, on this device. Zuno has no copy, so download them now and then.',
    hue: 'blue',
    in: 'data',
    at: '.much + .drawer, .ph-set .drawer',
    next: 'Start writing',
    art: (
      <span className="t-card">
        <Line icon="laptop" hue="lime">
          This browser
        </Line>
        <Line icon="file-text" hue="blue">
          Your documents
        </Line>
      </span>
    ),
  },
];

/** A short walk through Zuno, the first time someone comes in. It opens the real screens and points at the real buttons. */
export function Tour() {
  const [seen, setSeen] = useStored('toured', false);
  const more = again.use();
  if (seen && !more) return null;
  return (
    <Walk
      onEnd={() => {
        setSeen(true);
        again.set(false);
      }}
    />
  );
}

function Walk({ onEnd }: { onEnd: () => void }) {
  const [at, setAt] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [place, setPlace] = useState<{ x: number; y: number }>();
  const name = useLibrary((l) => l.people[me].name).split(' ')[0];
  const phone = usePhone();
  const still = useReducedMotion();
  const card = useRef<HTMLDivElement>(null);
  const on = useRef<HTMLButtonElement>(null);
  /** The page made on the way. If nobody writes in it, it goes again. */
  const page = useRef('');
  const stop = stops[at];

  const openPage = () => {
    // Someone may have pressed the real button instead of the one on the card.
    const here = library().docs.get(docIn(location.hash) ?? '');
    if (here && untouchedPage(here)) page.current = here.id;
    if (!library().docs.has(page.current)) page.current = createDoc().id;
    go(to.doc(page.current));
  };
  const visit = (n: number) => {
    const { in: where } = stops[n];
    if (where === 'page') openPage();
    else if (where) go(where === 'home' ? to.recents : to.settings('data'));
    setAt(n);
  };
  const finish = () => {
    openPage();
    onEnd();
  };
  const skip = () => {
    settle(page.current);
    const made = library().docs.get(page.current);
    if (made && untouchedPage(made)) leave(to.doc(made.id), to.recents, () => void eraseDoc(made.id));
    onEnd();
  };

  // What it points at can arrive late, move or scroll. Looking once a frame follows all of that, and only while the tour is open.
  useEffect(() => {
    let frame = 0;
    let shown = false;
    const look = () => {
      frame = requestAnimationFrame(look);
      const box = card.current!;
      const size = { width: box.offsetWidth, height: box.offsetHeight };
      const room = { width: innerWidth, height: innerHeight - covered() };
      const target = stop.at ? [...document.querySelectorAll(stop.at)].find((el) => el.getClientRects().length) : undefined;
      if (target && !shown) {
        shown = true;
        void target.scrollIntoView({ block: 'nearest' });
      }
      const { x, y, width, height } = target?.getBoundingClientRect() ?? { x: 0, y: 0, width: 0, height: 0 };
      const next = target ? { x: Math.round(x) - 6, y: Math.round(y) - 6, width: Math.round(width) + 12, height: Math.round(height) + 12 } : null;
      const spotAt = next ? beside(next, size, room) : { x: Math.round((room.width - size.width) / 2), y: Math.round((room.height - size.height) / 2) };
      setSpot((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
      setPlace((was) => (was && was.x === spotAt.x && was.y === spotAt.y ? was : spotAt));
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [stop]);

  // A screen reader then says the title and the text of the new stop.
  useEffect(() => on.current?.focus({ preventScroll: true }), [at, !place]);

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') skip();
  };
  const move = still ? { duration: 0 } : spring;

  return (
    <div className="tour" onKeyDown={keys}>
      {!at && <div className="tour-dim" />}
      {spot && <motion.div className="tour-ring" initial={false} animate={spot} transition={move} />}
      {/* It is measured out of sight first, so it doesn't fly in from the corner. */}
      <motion.div key={place ? 'here' : 'measured'} ref={card} className="tour-card" style={{ visibility: place ? 'visible' : 'hidden' }} initial={false} animate={place} transition={move}>
        <section key={at} role="dialog" aria-labelledby="tour-t" aria-describedby="tour-d">
          <div className={`tour-art graph c-${stop.hue}`} aria-hidden="true">
            <svg viewBox="362 30 130 234">
              <Walker />
            </svg>
            <div>{stop.art}</div>
          </div>
          <h2 id="tour-t" className="h">
            {at ? stop.title : name === 'You' ? 'Hi there!' : `Hi ${name}!`}
          </h2>
          <p id="tour-d">
            {stop.text}
            {stop.title === 'Find any word' && !phone && keysOf('search') && ` Or press ${capsOf(keysOf('search')).join(' ')}.`}
          </p>
          <div className="row">
            {at ? (
              <span className="grow mut num">
                {at} of {stops.length - 1}
              </span>
            ) : (
              <span className="grow" />
            )}
            {at > 1 && (
              <button type="button" className="btn outline" onClick={() => visit(at - 1)}>
                Back
              </button>
            )}
            {!at && (
              <button type="button" className="btn outline" onClick={skip}>
                Not now
              </button>
            )}
            <button type="button" className="btn primary" ref={on} onClick={() => (at === stops.length - 1 ? finish() : visit(at + 1))}>
              {stop.next}
            </button>
          </div>
          {at > 0 && (
            <button type="button" className="btn icon tour-x" aria-label="End the tour" title="End the tour" onClick={skip}>
              <Icon name="x" />
            </button>
          )}
        </section>
      </motion.div>
    </div>
  );
}
