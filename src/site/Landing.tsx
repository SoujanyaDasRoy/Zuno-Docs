import { animate, inView, stagger } from 'motion';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { spring } from '../ui/motion.ts';
import { Film, Stroll } from './Film.tsx';
import { Foot, GitHub, links, Top } from './frame.tsx';

// The home page. The build writes it into index.html (write.tsx), so its words are there before any script runs.

const up = './';
const pics = import.meta.glob<string>('./pic/*-{light,dark}.webp', { eager: true, import: 'default' });

/** A picture of the app, once for each theme. The browser never fetches the hidden one. */
const Picture = ({ of, width, height, alt }: { of: string; width: number; height: number; alt: string }) =>
  ['light', 'dark'].map((theme) => (
    <picture key={theme} className={`on-${theme}`}>
      <img src={pics[`./pic/${of}-${theme}.webp`]} width={width} height={height} loading="lazy" alt={alt} />
    </picture>
  ));

const wantsStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Puts the parts aside, and lets them come to their places one after another once their box is scrolled to. */
function useArrive<T extends Element>(parts: string, from: { x?: number; y?: number; rotate?: number }) {
  const box = useRef<T>(null);
  useEffect(() => {
    if (wantsStill()) return;
    const items = box.current!.querySelectorAll(parts);
    animate(items, { opacity: 0, ...from }, { duration: 0 });
    return inView(
      box.current!,
      () => {
        animate(items, { opacity: 1, x: 0, y: 0, rotate: 0 }, { ...spring, stiffness: 260, damping: 26, delay: stagger(0.08) });
      },
      { margin: '0px 0px -18% 0px' },
    );
    // What moves, and from where, never changes.
  }, []);
  return box;
}

type FolderProps = {
  id: string;
  hue: string;
  icon: IconName;
  tab: string;
  title: string;
  text: string;
  /** What stands under the words */
  more?: ReactNode;
  /** The picture shows a whole window of the app, so nothing of it is cut off. */
  whole?: boolean;
  children: ReactNode;
};

const folders: FolderProps[] = [
  {
    id: 'add',
    hue: 'violet',
    icon: 'plus',
    tab: 'Add anything',
    title: 'Press / to add anything',
    text: 'A table, a picture, a checklist, code or maths. Pick it from the list and keep typing.',
    children: (
      <figure>
        <Picture of="slash" width={1216} height={896} alt="A menu under the slash offers text, headings, a checklist and lists." />
      </figure>
    ),
  },
  {
    id: 'print',
    hue: 'green',
    icon: 'files',
    tab: 'Ready to print',
    title: 'Write first, lay it out later',
    text: 'Canvas is one long page for getting ideas down. Pages shows each sheet as it will print.',
    // site.css shows the picture that belongs to the choice, so it works without a script.
    more: (
      <fieldset className="flip">
        <legend className="said-only">How the document looks</legend>
        <label>
          <input type="radio" name="flip" defaultChecked />
          Canvas
        </label>
        <label>
          <input type="radio" name="flip" />
          Pages
        </label>
      </fieldset>
    ),
    children: (
      <>
        <figure className="canvas">
          <Picture of="canvas" width={1520} height={960} alt="Biology notes as one long page." />
        </figure>
        <figure className="sheets">
          <Picture of="pages" width={1520} height={960} alt="The same notes on a sheet of paper, with a ruler above it." />
        </figure>
      </>
    ),
  },
  {
    id: 'search',
    hue: 'yellow',
    icon: 'search',
    tab: 'Search',
    title: 'Find it by any word',
    text: 'Search reads the text of all your documents, not only their names.',
    whole: true,
    children: (
      <figure>
        <Picture of="find" width={1152} height={552} alt="Searching for four finds the documents Birthday dinner and Biology." />
      </figure>
    ),
  },
  {
    id: 'versions',
    hue: 'blue',
    icon: 'history',
    tab: 'Old versions',
    title: 'Changed your mind? Go back',
    text: 'Zuno keeps older versions as you write. See what changed, word by word, and bring one back without losing today’s.',
    children: (
      <figure>
        <Picture of="old" width={1520} height={960} alt="An older version of a letter. Words that went are crossed out, and new ones are underlined." />
      </figure>
    ),
  },
  {
    id: 'save',
    hue: 'orange',
    icon: 'download',
    tab: 'Word and PDF',
    title: 'Bring your Word files',
    text: 'Open one and keep writing. Then download it as Word, PDF, a web page or Markdown.',
    whole: true,
    children: (
      <figure>
        <Picture of="save" width={1312} height={814} alt="The Download window offers Word, PDF, web page, Markdown and plain text." />
      </figure>
    ),
  },
];

/** One folder of the cabinet. Its picture slides up into it, the way a sheet of paper does. */
function Folder({ id, hue, icon, tab, title, text, more, whole, children, place }: FolderProps & { place: number }) {
  const box = useArrive<HTMLDivElement>('figure:not(.sheets) img', { y: 120 });
  return (
    <>
      <div className="mark" id={id} />
      <article className={`folder c-${hue}`} style={{ '--n': place } as CSSProperties}>
        <a className="tab" href={`#${id}`}>
          <Icon name={icon} size={18} />
          <span>{tab}</span>
        </a>
        <div ref={box} className={`graph band place${whole ? ' whole' : ''}`}>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
            {more}
          </div>
          {children}
        </div>
      </article>
    </>
  );
}

function Files() {
  const sides = useArrive<HTMLDivElement>('.idx', { x: -120, rotate: -8 });
  return (
    <section className="keep" id="files">
      <div className="within">
        <h2>Your writing stays on your device</h2>
        <p>Zuno saves your documents in your browser, not on a server. That also means they don’t follow you to your other devices yet.</p>
        <div ref={sides} className="sides">
          <div className="yours">
            <h3>
              <Icon name="laptop" size={20} />
              In your browser
            </h3>
            <Picture of="docs" width={1395} height={698} alt="Six documents on coloured cards: a birthday dinner, biology notes, a meeting, a letter, a reading list and a road trip." />
          </div>
          {/* The same list as on the sign-up page. Change it together with server/people/auth.ts. */}
          <figure className="idx">
            <figcaption>On Zuno’s server</figcaption>
            <ul>
              <li>Your name</li>
              <li>Your email</li>
              <li>Your picture</li>
              <li>Your sign-ins</li>
            </ul>
            <p>Not here: anything you write.</p>
          </figure>
        </div>
        <ul className="facts">
          <li>
            <Icon name="wifi-off" size={20} />
            Keeps working without internet
          </li>
          <li>
            <Icon name="download" size={20} />
            Download everything, any time you like
          </li>
          <li>
            <Icon name="lock-keyhole" size={20} />
            No ads and no tracking
          </li>
        </ul>
      </div>
    </section>
  );
}

function Open() {
  const tags = useArrive<HTMLDivElement>('a', { y: -60, rotate: -9 });
  return (
    <section className="within open" id="open">
      <h2>Free, with nothing hidden</h2>
      <div ref={tags} className="tags">
        <a className="c-blue" href={links.code}>
          <GitHub />
          <b>See the code</b>
          <span>All of Zuno’s code is public. Read how it works, or run your own copy.</span>
        </a>
        <a className="c-yellow" href={links.issues}>
          <Icon name="message-square" />
          <b>Contribute</b>
          <span>Tell us what’s broken, or what you wish Zuno could do.</span>
        </a>
        <a className="c-pink" href={links.sponsor}>
          <Icon name="heart" />
          <b>Sponsor</b>
          <span>Zuno has no ads. See what your support would pay for.</span>
        </a>
      </div>
    </section>
  );
}

/** Honest answers to what people ask before they trust a new editor. Change them when Zuno can do more. */
const answers = [
  {
    ask: 'Is Zuno free?',
    say: 'Yes. There’s no trial and no paid plan. The code is open source, so you can also run your own copy.',
  },
  {
    ask: 'What happens if I clear my browser’s data?',
    say: 'Your documents are deleted with it, and Zuno has no copy. So download everything now and then: it’s one button in Settings, and you get a single ZIP file.',
  },
  {
    ask: 'Can I use it on my phone and my laptop?',
    say: 'Yes, but each one keeps its own documents for now. Having the same documents on every device is planned.',
  },
  {
    ask: 'Can I work on a document with other people?',
    say: 'Not yet. Sharing is planned. Until then, you can download a document and send it to them.',
  },
  {
    ask: 'Do I need the internet?',
    say: 'Only to sign in. After that Zuno opens without it in the same browser, and saves while you write.',
  },
];

function Faq() {
  // The walking sheet comes in once you reach the questions.
  const box = useRef<HTMLElement>(null);
  const [waits, setWaits] = useState(false);
  useEffect(() => {
    if (wantsStill()) return;
    setWaits(true);
    return inView(box.current!, () => setWaits(false), { amount: 0.5 });
  }, []);
  return (
    <section ref={box} className={`faq${waits ? ' waits' : ''}`} id="faq">
      <div className="within">
        <h2>Before you start</h2>
        <div>
          {answers.map(({ ask, say }, i) => (
            <details key={ask} open={!i}>
              <summary>
                {ask}
                <Icon name="chevron-down" size={20} />
              </summary>
              <p>{say}</p>
            </details>
          ))}
        </div>
        <Stroll />
      </div>
    </section>
  );
}

export const Landing = () => (
  <>
    <Top up={up} />
    <main id="main" tabIndex={-1}>
      <section className="within first">
        <h1>
          Write documents <span>that stay yours.</span>
        </h1>
        <p>Quick notes or full reports, in one free editor. It works offline and saves everything on your own device.</p>
        <div className="begin">
          <a className="btn primary" href="sign-up/">
            Get Zuno free
          </a>
          <a className="btn calm" href="#features">
            See how it works
          </a>
        </div>
        <Film />
      </section>

      <section className="within holds" id="features">
        <h2>From quick note to finished document</h2>
        {/* A filing cabinet. The folders slide over each other, and their tabs become a row. */}
        <div className="cabinet">
          {folders.map((folder, i) => (
            <Folder key={folder.id} {...folder} place={i} />
          ))}
        </div>
      </section>

      <Files />
      <Open />
      <Faq />
    </main>
    <Foot up={up} />
  </>
);
