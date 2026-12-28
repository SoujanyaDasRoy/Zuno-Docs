import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useLayoutEffect, useState, type ComponentType, type ReactNode } from 'react';
import { lastDone } from '../library/activity.ts';
import { duplicate, inside, nameOf, save, useLibrary } from '../library/library.ts';
import { dropThing, to, type Thing } from '../library/links.ts';
import { folderOf, isLive, isRightIn } from '../library/places.ts';
import { activity } from '../library/search.ts';
import { count, langOf } from '../library/text.ts';
import type { Doc, Folder, Tag } from '../library/types.ts';
import { daysLeft, KEPT_DAYS } from '../library/when.ts';
import { Avatar, FolderMark, Left, Mark, PageMark, PaperTag, Sign, strip, TagMark } from '../ui/bits.tsx';
import { useScroll, useStored } from '../ui/hooks.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { bouncy, spring } from '../ui/motion.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { Preview } from './Preview.tsx';
import { Start, type StartProps } from './Start.tsx';
import './home.css';

/** Which documents to show. */
export type Place = { name: 'recents' | 'starred' | 'folders' | 'bin' } | { name: 'folder' | 'tag'; id: string };

type Props = StartProps & {
  place: Place;
  phone: boolean;
  /** The button that opens and closes the sidebar. */
  toggle: ReactNode;
  /** For the top of a phone: the workspace's name, and your picture. Each opens its menu. */
  workspace: ReactNode;
  account: ReactNode;
  /** The files in the Recycle Bin, below the documents there. */
  Files: ComponentType<{ phone: boolean }>;
  /** The ⋯ button of a folder or a tag. */
  More: ComponentType<{ folder?: Folder; tag?: Tag; className?: string; size?: 16 | 20 }>;
  onMove: (doc: Doc) => void;
  onPut: (thing: Thing, folder: string) => void;
  onBin: (doc: Doc) => void;
  onPutBack: (doc: Doc) => void;
  onEmptyBin: () => void;
  onSearch: () => void;
  onNewFolder: () => void;
};

/** Enough to fill a big screen a few times over. The rest wait behind a button, so a huge workspace still opens at once. */
const MANY = 48;

let arrived = false;

const empties: Partial<Record<Place['name'], string>> = {
  recents: 'No documents yet. Start with a blank one.',
  starred: 'Star a document and it stays here.',
  folder: 'This folder is empty.',
  tag: 'No document has this tag yet. Add one from the top of any document.',
  bin: 'The Recycle Bin is empty.',
};

export function Home({
  place,
  phone,
  toggle,
  workspace,
  account,
  Files,
  More,
  onSearch,
  onNew,
  onOpen,
  onMarkdown,
  onMove,
  onPut,
  onBin,
  onPutBack,
  onEmptyBin,
  onNewFolder,
}: Props) {
  const library = useLibrary((l) => l);
  const { docs, folders, files } = library;
  const tags = useLibrary((l) => l.tags);
  const people = useLibrary((l) => l.people);
  const space = useLibrary((l) => l.space);
  const list = useLibrary((l) => l.list);
  const [by, setBy] = useState<'all' | 'opened' | 'edited'>('all');
  const [look, setLook] = useStored<'grid' | 'list'>('look', 'grid');
  const [most, setMost] = useState(MANY);

  const id = 'id' in place ? place.id : null;
  const key = place.name + (id ?? '');
  const scroller = useScroll(key);
  useLayoutEffect(() => void setTimeout(() => (arrived = true), 100), []);

  const folder = place.name === 'folder' ? folders.find((f) => f.id === id) : undefined;
  const tag = place.name === 'tag' ? tags.find((t) => t.id === id) : undefined;
  const live = [...docs.values()].filter(isLive);
  const within = (id: string | null) => live.filter((d) => isRightIn(id, d, library));
  const recents = place.name === 'recents' || (place.name === 'folders' && !phone);
  const picked =
    place.name === 'bin'
      ? [...docs.values()].filter((d) => d.binned)
      : place.name === 'starred'
        ? live.filter((d) => d.star)
        : place.name === 'folder'
          ? within(id)
          : place.name === 'tag'
            ? live.filter((d) => d.tags.includes(id!))
            : by === 'opened'
              ? live.filter((d) => d.opened)
              : live;
  const time = (d: Doc) => (place.name === 'bin' ? d.binned! : !recents || by === 'all' ? activity(d) : d[by]);
  const shown = picked.sort((a, b) => time(b) - time(a));
  const lost = place.name === 'bin' && [...files.values()].some((f) => f.binned);

  const homeOf = (doc: Doc) => folderOf(doc, library);
  const line = (doc: Doc) => (doc.binned ? <Left days={daysLeft(doc.binned)} of={KEPT_DAYS} /> : lastDone(doc));
  /** What you can do with a document. In the bin that is one thing, so it is a button and not a menu. */
  const more = (doc: Doc, small = true) =>
    doc.binned ? (
      <button
        type="button"
        className={`btn icon ${small ? 'outline sm' : 'ghost'}`}
        aria-label={`Put ${nameOf(doc)} back`}
        title="Put it back"
        onClick={() => onPutBack(doc)}
      >
        <Icon name="rotate-ccw" size={small ? 16 : 20} />
      </button>
    ) : (
      <Menu
        label={`More for ${nameOf(doc)}`}
        className={`btn ghost icon ${small ? 'sm' : ''}`}
        items={[
          { text: doc.star ? 'Remove the star' : 'Star', icon: 'star', pick: () => save(doc.id, { star: !doc.star }) },
          { text: 'Move to a folder', icon: 'folder-input', pick: () => onMove(doc) },
          { text: 'Duplicate', icon: 'copy', pick: () => duplicate(doc) },
          'line',
          { text: 'Move to Recycle Bin', icon: 'trash-2', red: true, pick: () => onBin(doc) },
        ]}
      >
        <Icon name="ellipsis" />
      </Menu>
    );
  const rest = shown.length > most && (
    <button type="button" className="btn outline rest" onClick={() => setMost(Infinity)}>
      Show all {shown.length} documents
    </button>
  );

  const kids = folders.filter((f) => f.parent === (place.name === 'folder' ? id : null));
  const title = recents
    ? 'Recents'
    : place.name === 'starred'
      ? 'Starred'
      : place.name === 'bin'
        ? 'Recycle Bin'
        : place.name === 'folders'
          ? 'Folders'
          : (folder?.name ?? tag?.name ?? '');

  if (phone) {
    const today = shown.findIndex((d) => time(d) < new Date().setHours(0, 0, 0, 0));
    const row = (doc: Doc) => (
      <motion.div key={doc.id} layout="position" transition={spring} className={`pr c-${homeOf(doc)?.hue ?? 'grey'}`}>
        <a href={to.doc(doc.id)}>
          <motion.span className="tile" style={{ rotate: shown.indexOf(doc) % 2 ? 4 : -5 }}>
            <motion.span layoutId={`mat-${doc.id}`} className="mat" style={{ borderRadius: 12 }} transition={spring} />
            <Icon name="file-text" size={20} />
          </motion.span>
          <span className="grow">
            <b className="cut" dir="auto" lang={langOf(nameOf(doc))}>
              {nameOf(doc)}
            </b>
            <small className="cut">
              {place.name !== 'folder' && (doc.template || homeOf(doc)) && <i>{doc.template ? 'Template' : homeOf(doc)!.name}</i>}
              {line(doc)}
            </small>
          </span>
          {doc.star && <Icon name="star" size={18} className="starred" />}
        </a>
        {more(doc, false)}
      </motion.div>
    );
    const folderRow = (f: Folder) => {
      const inner = folders.filter((x) => x.parent === f.id).length;
      return (
        <div key={f.id} className={`pr c-${f.hue}`}>
          <a href={to.folder(f.id)}>
            <span className="tile">
              <span className="mat" />
              <Icon name="folder" size={20} />
            </span>
            <span className="grow">
              <b className="cut" dir="auto">
                {f.name}
              </b>
              <small>{docCount(within(f.id).length) + (inner ? `, ${count(inner, 'folder')}` : '')}</small>
            </span>
          </a>
          <More folder={f} size={20} />
        </div>
      );
    };
    /** One part of the Folders page. Starred is left out: it has a place of its own at the bottom of the screen. */
    const section = (sectionId: string) => {
      if (sectionId === 'folders')
        return (
          <>
            <h2 className="ph-l">Folders</h2>
            {kids.map(folderRow)}
            <button type="button" className="btn outline wide" onClick={onNewFolder}>
              <Icon name="folder-plus" />
              New folder
            </button>
          </>
        );
      if (sectionId === 'tags')
        return (
          tags.length > 0 && (
            <>
              <h2 className="ph-l">Tags</h2>
              {tags.map((t) => (
                <div key={t.id} className="pt">
                  <a className="go" href={to.tag(t.id)}>
                    <PaperTag name={t.name} hue={t.hue} />
                    <span className="mut">{docCount(live.filter((d) => d.tags.includes(t.id)).length)}</span>
                  </a>
                  <More tag={t} size={20} />
                </div>
              ))}
            </>
          )
        );
      const own = list.own.find((s) => s.id === sectionId);
      return (
        own && (
          <>
            <h2 className="ph-l" dir="auto">
              {own.name}
            </h2>
            {inside(own).map((t) => (
              <a key={t.address} className="pt" href={t.address}>
                {t.kind === 'tag' ? (
                  <PaperTag name={t.name} hue={t.hue} />
                ) : (
                  <>
                    <Mark kind={t.kind} hue={t.hue} />
                    <span className="grow cut" dir="auto" lang={langOf(t.name)}>
                      {t.name}
                    </span>
                  </>
                )}
              </a>
            ))}
          </>
        )
      );
    };
    return (
      <>
        <header className={`ph-bar ${strip(space.hue)}`}>
          {folder || tag || place.name === 'bin' ? (
            <a className="btn icon" href={folder?.parent ? to.folder(folder.parent) : to.folders} aria-label="Back to folders">
              <Icon name="chevron-left" size={24} />
            </a>
          ) : (
            <Sign hue={space.hue} />
          )}
          {workspace}
          {(folder || tag) && <More folder={folder} tag={tag} className="btn icon" size={20} />}
          {account}
        </header>
        <motion.main tabIndex={-1} ref={scroller} key={key} layoutScroll className="ph-s">
          <div className={`ph-top ${strip(space.hue)}`}>
            <motion.h1 className="h" dir="auto" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={spring}>
              {title}
            </motion.h1>
            {recents && (
              <>
                <button type="button" className="input ph-find" onClick={onSearch}>
                  <Icon name="search" size={18} />
                  Search
                </button>
                <Start onNew={onNew} onOpen={onOpen} onMarkdown={onMarkdown} folder={null} phone />
              </>
            )}
          </div>
          {place.name === 'folders' ? (
            <>
              {list.sections
                .filter((s) => !list.off.includes(s))
                .map((s) => (
                  <Fragment key={s}>{section(s)}</Fragment>
                ))}
              <h2 className="ph-l">More</h2>
              <a className="pt" href={to.bin}>
                <Icon name="trash-2" size={20} />
                Recycle Bin
              </a>
            </>
          ) : (
            <>
              {folder && kids.map(folderRow)}
              {recents && today !== 0 && shown.length > 0 && <h2 className="ph-l">Today</h2>}
              {shown.slice(0, recents && today >= 0 ? Math.min(today, most) : most).map(row)}
              {recents && today >= 0 && <h2 className="ph-l">Earlier</h2>}
              {recents && today >= 0 && shown.slice(today, most).map(row)}
              {!shown.length && !lost && !(folder && kids.length) && <p className="empty">{empties[place.name] ?? empties.recents}</p>}
              {rest}
              {lost && <Files phone />}
              {place.name === 'bin' && (shown.length > 0 || lost) && (
                <button type="button" className="btn outline red wide" onClick={onEmptyBin}>
                  <Icon name="trash-2" />
                  Empty the bin
                </button>
              )}
            </>
          )}
        </motion.main>
      </>
    );
  }

  return (
    <>
      <header className="bar two">
        <div>
          {toggle}
          <nav className="crumb" aria-label="Location">
            {folder?.parent && <Up folder={folders.find((f) => f.id === folder.parent)} onPut={onPut} />}
            <b className="cut" dir="auto">
              {title}
            </b>
          </nav>
        </div>
      </header>
      <motion.main tabIndex={-1} ref={scroller} layoutScroll className="home">
        <div className="wrap">
          {recents ? (
            <section className={strip(space.hue)}>
              <h1 className="h">Start something new</h1>
              <Start onNew={onNew} onOpen={onOpen} onMarkdown={onMarkdown} folder={null} phone={false} />
            </section>
          ) : (
            <section className={strip(folder?.hue ?? tag?.hue ?? (place.name === 'starred' ? 'yellow' : 'grey'))}>
              <motion.span
                key={key}
                className="crest"
                initial={{ rotate: -40, scale: 0.5 }}
                animate={{ rotate: -8, scale: 1 }}
                transition={bouncy}
              >
                {tag ? (
                  <TagMark hue={tag.hue} />
                ) : (
                  <Icon name={({ starred: 'star', bin: 'trash-2' }[place.name as string] as IconName) ?? 'folder-open'} size={24} />
                )}
              </motion.span>
              <div className="grow">
                <h1 className="h cut" dir="auto" lang={langOf(title)}>
                  {title}
                </h1>
                <p>{place.name === 'bin' ? `Documents and files stay here for ${KEPT_DAYS} days, then they are deleted.` : docCount(shown.length)}</p>
              </div>
              {folder && (
                <button type="button" className="btn outline" onClick={() => onNew({ folder: folder.id })}>
                  <Icon name="square-pen" />
                  New document here
                </button>
              )}
              {(folder || tag) && <More folder={folder} tag={tag} className="btn outline icon" />}
              {place.name === 'bin' && (shown.length > 0 || lost) && (
                <button type="button" className="btn outline red" onClick={onEmptyBin}>
                  <Icon name="trash-2" />
                  Empty the bin
                </button>
              )}
            </section>
          )}
          {folder && kids.length > 0 && (
            <div className="folders">
              {kids.map((f) => (
                <a key={f.id} className="btn outline" href={to.folder(f.id)}>
                  <FolderMark hue={f.hue} solid />
                  <span dir="auto">{f.name}</span>
                  <span className="mut num">{within(f.id).length}</span>
                </a>
              ))}
            </div>
          )}
          <div className="row between recent">
            <h2 className={recents ? 'h' : lost && shown.length ? 'h of-bin' : 'said-only'}>{recents ? 'Pick up where you left off' : 'Documents'}</h2>
            <div className="row tools-r">
              {recents && (
                <Segmented
                  label="Which documents to show"
                  value={by}
                  onPick={setBy}
                  options={[
                    { value: 'all', text: 'All' },
                    { value: 'opened', text: 'Opened' },
                    { value: 'edited', text: 'Edited' },
                  ]}
                />
              )}
              {shown.length > 0 && (
                <Segmented
                  label="Layout"
                  className="only"
                  value={look}
                  onPick={setLook}
                  options={[
                    { value: 'grid', name: 'Grid', icon: 'layout-grid' },
                    { value: 'list', name: 'List', icon: 'rows-3' },
                  ]}
                />
              )}
            </div>
          </div>
          {look === 'grid' ? (
            <div className="docs" key={key}>
              <AnimatePresence mode="popLayout" initial={!arrived}>
                {shown.slice(0, most).map((doc, i) => (
                  <Card key={doc.id} doc={doc} place={i} folder={homeOf(doc)} by={people[doc.by]} line={line(doc)} more={more(doc)} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            shown.length > 0 && (
              <table className="t l">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col" className="w-f">
                      Folder
                    </th>
                    <th scope="col" className="w-t">
                      Tags
                    </th>
                    <th scope="col" className="w-a">
                      {place.name === 'bin' ? 'Time left' : 'Last activity'}
                    </th>
                    <th scope="col" className="w-m">
                      <span className="said-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.slice(0, most).map((doc) => {
                    const home = homeOf(doc);
                    return (
                      <motion.tr key={doc.id} layout="position" transition={spring}>
                        <td>
                          <span className="l-n">
                            <PageMark hue={home?.hue ?? 'grey'} />
                            <a href={to.doc(doc.id)}>
                              <b className="cut" dir="auto" lang={langOf(nameOf(doc))}>
                                {nameOf(doc)}
                              </b>
                            </a>
                            {doc.star && <Icon name="star" size={14} className="starred" />}
                          </span>
                        </td>
                        <td className="w-f">
                          {doc.template && 'Template'}
                          {home && !doc.template && (
                            <a href={to.folder(home.id)}>
                              <FolderMark hue={home.hue} solid />
                              <span className="cut">{home.name}</span>
                            </a>
                          )}
                        </td>
                        <td className="w-t">
                          <span className="l-t">
                            {tags
                              .filter((t) => doc.tags.includes(t.id))
                              .map((t) => (
                                <a key={t.id} href={to.tag(t.id)}>
                                  <TagMark hue={t.hue} />
                                  {t.name}
                                </a>
                              ))}
                          </span>
                        </td>
                        <td className="w-a">
                          <span className="l-a">
                            <Avatar {...people[doc.by]} size={20} />
                            <span className="cut">{line(doc)}</span>
                          </span>
                        </td>
                        <td className="w-m">{more(doc)}</td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )
          )}
          {!shown.length && !lost && <p className="empty">{empties[place.name] ?? empties.recents}</p>}
          {rest}
          {lost && <Files phone={false} />}
        </div>
      </motion.main>
    </>
  );
}

const docCount = (n: number) => (n === 0 ? 'No documents' : count(n, 'document'));

const Up = ({ folder, onPut }: { folder?: Folder; onPut: Props['onPut'] }) =>
  folder && (
    <>
      <a href={to.folder(folder.id)} {...dropThing((thing) => onPut(thing, folder.id))}>
        <FolderMark hue={folder.hue} solid />
        {folder.name}
      </a>
      <Icon name="chevron-right" size={14} />
    </>
  );

type CardProps = {
  doc: Doc;
  place: number;
  folder?: Folder;
  by: { initials: string; hue: string; picture?: string };
  line: ReactNode;
  more: ReactNode;
  ref?: React.Ref<HTMLElement>;
};
/** A sheet of paper on a mat in its folder's colour. When you open it, the mat grows into the strip at the top of the page. */
function Card({ doc, place, folder, by, line, more, ref }: CardProps) {
  const name = nameOf(doc);
  return (
    <motion.article
      ref={ref}
      className={`doc c-${folder?.hue ?? 'grey'} ${doc.binned ? 'gone' : ''}`}
      layout="position"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0, transition: { ...spring, delay: arrived ? 0 : Math.min(place, 11) * 0.035 } }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
      transition={spring}
    >
      <motion.span layoutId={`mat-${doc.id}`} className="mat graph" style={{ borderRadius: 18 }} transition={spring} />
      <a href={to.doc(doc.id)}>
        <span className="doc-p">
          <span className={`pp ${langOf(name) ? 'rtl' : ''}`}>
            {(folder || doc.template) && (
              <span className="tab">
                <Icon name={doc.template ? 'layout-template' : 'folder'} size={14} />
                {doc.template ? 'Template' : folder!.name}
              </span>
            )}
            <Preview doc={doc} />
          </span>
        </span>
        <span className="doc-m">
          <Avatar {...by} />
          <span className="grow">
            <b className="cut" dir="auto" lang={langOf(name)}>
              {name}
            </b>
            <small className="cut">{line}</small>
          </span>
          {doc.star && <Icon name="star" size={14} className="starred" />}
        </span>
      </a>
      <span className="doc-x">{more}</span>
    </motion.article>
  );
}
