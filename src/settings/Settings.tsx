import { motion } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { me } from '../library/people.ts';
import { Avatar, strip } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { sizes, useLook } from '../ui/look.ts';
import { bouncy } from '../ui/motion.ts';
import { plain } from '../ui/paper.ts';
import { About, version } from './About.tsx';
import { Account } from './Account.tsx';
import { Data, useRoom } from './Data.tsx';
import { Keyboard } from './Keyboard.tsx';
import { Look } from './Look.tsx';
import { Pages } from './Pages.tsx';
import { pages, type PageId } from './pages.ts';
import { Workspace } from './Workspace.tsx';
import { You } from './You.tsx';
import './settings.css';

type Props = {
  /** Without one: the first page, or on a phone the list of them. */
  page?: PageId;
  phone: boolean;
  /** The button that opens and closes the sidebar. */
  toggle: ReactNode;
  /** Makes the ZIP file. It needs the editor's own code, which settings can't reach. */
  onDownload: () => Promise<void>;
};

export function Settings({ page, phone, toggle, onDownload }: Props) {
  const you = useLibrary((l) => l.people[me]);
  const space = useLibrary((l) => l.space);
  const scroller = useRef<HTMLElement>(null);
  // Newer browsers hand back a promise from scrollTo, and an effect may not.
  useLayoutEffect(() => void scroller.current?.scrollTo(0, 0), [page]);

  const now = pages.find((p) => p.id === page) ?? pages[0];
  const hue = { you: you.hue, account: 'green', look: 'violet', workspace: space.hue, pages: 'pink', keyboard: 'orange', data: 'blue', about: 'lime' }[now.id];
  const body = {
    you: <You />,
    account: <Account />,
    look: <Look />,
    workspace: <Workspace />,
    pages: <Pages phone={phone} />,
    keyboard: <Keyboard />,
    data: <Data onDownload={onDownload} />,
    about: <About />,
  }[now.id];

  if (phone) {
    const look = strip(page ? hue : 'lime');
    return (
      <>
        <header className={`ph-bar ${look}`}>
          <a className="btn icon" href={page ? to.settings() : to.recents} aria-label={page ? 'Back to Settings' : 'Back to Recents'}>
            <Icon name="chevron-left" size={24} />
          </a>
        </header>
        <main ref={scroller} tabIndex={-1} className="ph-s">
          <div className={`ph-top ${look}`}>
            <h1 className="h">{page ? now.name : 'Settings'}</h1>
          </div>
          {page ? <div className="ph-set">{body}</div> : <Index />}
        </main>
      </>
    );
  }

  return (
    <>
      <header className="bar two">
        <div>
          {toggle}
          <nav className="crumb" aria-label="Location">
            <a href={to.settings()}>Settings</a>
            <Icon name="chevron-right" size={14} />
            <b>{now.name}</b>
          </nav>
        </div>
        <span className="state" title="Every change is saved in this browser at once">
          <Icon name="circle-check" />
          Saved
        </span>
      </header>
      <main ref={scroller} tabIndex={-1} className="home">
        <div className="wrap">
          <section className={`band graph place binder c-${hue}`}>
            <motion.span
              key={now.id}
              className="crest"
              initial={{ rotate: -40, scale: 0.5 }}
              animate={{ rotate: -8, scale: 1 }}
              transition={bouncy}
            >
              <Icon name={now.icon} size={24} />
            </motion.span>
            <h1 className="h">Settings</h1>
            <nav className="files" aria-label="Settings">
              {pages.map((p) => (
                <a key={p.id} href={to.settings(p.id)} aria-current={p === now ? 'page' : undefined}>
                  <Icon name={p.icon} />
                  {p.name}
                </a>
              ))}
            </nav>
          </section>
          {body}
        </div>
      </main>
    </>
  );
}

/** On a phone: every page, with what it is set to now. */
function Index() {
  const you = useLibrary((l) => l.people[me]);
  const space = useLibrary((l) => l.space);
  const { mode, size } = useLook();
  const account = useLibrary((l) => l.account);
  const room = useRoom();
  const rows: Record<Exclude<PageId, 'you'>, [hue: string, now: string]> = {
    account: ['green', account ? account.email : 'Not signed in'],
    look: ['violet', `${{ light: 'Light', dark: 'Dark', auto: 'Automatic' }[mode]}, ${sizes[size].toLowerCase()} text`],
    workspace: [space.hue, space.name],
    pages: ['pink', `${(space.paper ?? plain).size} for new documents`],
    keyboard: ['orange', 'For a keyboard you connect'],
    data: ['blue', `${room.total} in this browser`],
    about: ['green', `Version ${version}`],
  };
  return (
    <>
      <a className={`ph-me c-${you.hue}`} href={to.settings('you')}>
        <Avatar {...you} size={48} />
        <span className="grow">
          <b className="cut" dir="auto">
            {you.name}
          </b>
          <small>Your name, picture and colour</small>
        </span>
        <Icon name="chevron-right" />
      </a>
      {pages.map(
        (p) =>
          p.id !== 'you' && (
            <div key={p.id} className={`pr c-${rows[p.id][0]}`}>
              <a href={to.settings(p.id)}>
                <span className="tile">
                  <span className="mat" />
                  <Icon name={p.icon} size={20} />
                </span>
                <span className="grow">
                  <b>{p.name}</b>
                  <small className="cut">{rows[p.id][1]}</small>
                </span>
                <Icon name="chevron-right" />
              </a>
            </div>
          ),
      )}
    </>
  );
}
