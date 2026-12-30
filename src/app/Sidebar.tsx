import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { docMenu } from '../home/docMenu.ts';
import { inside, nameOf, useLibrary } from '../library/library.ts';
import { dropThing, to, type Kind } from '../library/links.ts';
import { me } from '../library/people.ts';
import { childrenOf, folderOf, isLive, isRightIn, pathOf } from '../library/places.ts';
import { langOf } from '../library/text.ts';
import type { Doc, Folder } from '../library/types.ts';
import { Avatar, FolderMark, Mark, Sign, TagMark } from '../ui/bits.tsx';
import { Fold } from '../ui/Fold.tsx';
import { useStored } from '../ui/hooks.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { capsOf, hint, keysOf, useKeys } from '../ui/keys.ts';
import { flipTheme, useLook } from '../ui/look.ts';
import { Menu } from '../ui/Menu.tsx';
import { bouncy, spring } from '../ui/motion.ts';
import { binDoc, newDoc, newFolder, putIn } from './actions.ts';
import { More, SpaceMenu, Who, YouMenu } from './menus.tsx';
import { Mine } from './Mine.tsx';
import { move } from './MoveDialog.tsx';
import type { Route } from './route.ts';

type Props = { open: boolean; onOpen: () => void; route: Route; onSearch: () => void };

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } } as const;

/** The full sidebar, a slim rail of icons when it is closed, or the same sidebar while you change what it shows. */
export function Sidebar({ route: address, ...rest }: Props) {
  // What was deleted is in the bin, not in its folder or in Assets.
  const binned = useLibrary((l) => 'id' in address && !!(l.docs.get(address.id) ?? l.files.get(address.id))?.binned);
  const route: Route = binned ? { name: 'bin' } : address.name === 'asset' ? { name: 'assets' } : address;
  return (
    <motion.div className="side-box" initial={false} animate={{ width: rest.open ? 256 : 52 }} transition={spring}>
      <AnimatePresence initial={false}>
        {route.name === 'sidebar' ? (
          <motion.nav key="mine" className="side mine" aria-label="Change your sidebar" {...fade}>
            <Mine>
              <Low route={route} />
            </Mine>
          </motion.nav>
        ) : rest.open ? (
          <motion.nav key="full" className="side" aria-label="Workspace" {...fade}>
            <Full {...rest} route={route} />
          </motion.nav>
        ) : (
          <motion.nav key="rail" className="side rail" aria-label="Workspace" {...fade}>
            <Rail {...rest} route={route} />
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const byName = (a: Doc, b: Doc) => nameOf(a).localeCompare(nameOf(b));

function Full({ route, onSearch }: Props) {
  const library = useLibrary((l) => l);
  const { docs, folders } = library;
  const tags = useLibrary((l) => l.tags);
  const list = useLibrary((l) => l.list);
  const space = useLibrary((l) => l.space);
  const you = useLibrary((l) => l.people[me]);
  const [folds, setFolds] = useStored<Record<string, boolean>>('folds', {});
  const flip = (id: string, open: boolean) => setFolds({ ...folds, [id]: !open });
  useKeys();

  const all = [...docs.values()].filter(isLive).sort(byName);
  const here = 'id' in route ? route.id : route.name;
  const doc = docs.get(here);
  /** The document you are in, and the ones it is a page inside of. */
  const trail = doc ? [doc, ...pathOf(doc, docs)] : [];
  const home = folderOf(doc, library)?.id;
  const holds = (folder: Folder): boolean =>
    home === folder.id || here === folder.id || folders.some((f) => f.parent === folder.id && holds(f));

  const more = (doc: Doc) => (
    <Menu label={`More for ${nameOf(doc)}`} align="start" items={docMenu(doc, (d) => move('doc', d.id), binDoc)}>
      <Icon name="ellipsis" />
    </Menu>
  );
  const line = (kind: Kind, id: string, name: string, hue: string) => (
    <Row key={id} href={to[kind](id)} on={here === id} mark={<Mark kind={kind} hue={hue} />} lang={langOf(name)} menu={kind === 'doc' && more(docs.get(id)!)}>
      {name}
    </Row>
  );
  const hueOf = (doc: Doc) => folderOf(doc, library)?.hue ?? 'grey';
  const page = (doc: Doc) => line('doc', doc.id, nameOf(doc), hueOf(doc));
  /** The same, with the pages inside it under it. */
  const nest = (doc: Doc): ReactNode => {
    const within = childrenOf(doc.id, docs).filter(isLive);
    if (!within.length) return page(doc);
    const open = folds[doc.id] ?? trail.includes(doc);
    return (
      <Branch
        key={doc.id}
        on={here === doc.id}
        href={to.doc(doc.id)}
        mark={<Mark kind="doc" hue={hueOf(doc)} />}
        name={nameOf(doc)}
        open={open}
        onFlip={() => flip(doc.id, open)}
        menu={more(doc)}
      >
        {within.map(nest)}
      </Branch>
    );
  };

  // Another tab may have deleted the folder something was just put in. It shows at the top level, never nowhere.
  const known = (id: string | null) => (folders.some((f) => f.id === id) ? id : null);
  const branch = (parent: string | null): ReactNode =>
    folders
      .filter((f) => known(f.parent) === parent)
      .map((folder, i) => {
        const open = folds[folder.id] ?? (holds(folder) || (!parent && !i));
        const right = all.filter((d) => isRightIn(folder.id, d, library));
        return (
          <Branch
            key={folder.id}
            on={here === folder.id}
            href={to.folder(folder.id)}
            mark={<FolderMark hue={folder.hue} open={open} />}
            name={folder.name}
            open={open}
            onFlip={() => flip(folder.id, open)}
            menu={<More folder={folder} align="start" />}
            drop={dropThing((thing) => putIn(thing, folder.id))}
          >
            {branch(folder.id)}
            {right.map(nest)}
            {!right.length && !folders.some((f) => f.parent === folder.id) && <p className="bare">Nothing here yet</p>}
          </Branch>
        );
      });

  const section = (id: string) => {
    const box = { id, onFlip: flip };
    if (id === 'starred') {
      const starred = all.filter((d) => d.star);
      return (
        <Section {...box} key={id} name="Starred" count={starred.length} open={folds.starred ?? true}>
          {starred.map(page)}
          {!starred.length && <p className="bare">Star a document to keep it here</p>}
        </Section>
      );
    }
    if (id === 'folders')
      return (
        <Section
          {...box}
          key={id}
          name="Folders"
          count={folders.filter((f) => !f.parent).length}
          open={folds.folders ?? true}
          drop={dropThing((thing) => putIn(thing, null))}
          extra={
            <button type="button" className="btn ghost icon" aria-label="New folder" title="New folder" onClick={() => newFolder()}>
              <Icon name="plus" size={14} />
            </button>
          }
        >
          {branch(null)}
          {all.filter((d) => isRightIn(null, d, library)).map(nest)}
        </Section>
      );
    if (id === 'tags')
      return (
        <Section {...box} key={id} name="Tags" count={tags.length} open={folds.tags ?? innerHeight > 900}>
          {tags.map((tag) => (
            <div key={tag.id} className={`ni fr ${here === tag.id ? 'on' : ''}`}>
              <a className="go" href={to.tag(tag.id)} aria-current={here === tag.id ? 'page' : undefined}>
                <TagMark hue={tag.hue} />
                <span className="grow cut" dir="auto">
                  {tag.name}
                </span>
              </a>
              <More tag={tag} align="start" />
              <small className="num">{all.filter((d) => d.tags.includes(tag.id)).length}</small>
            </div>
          ))}
          {!tags.length && <p className="bare">Add a tag at the top of any document</p>}
        </Section>
      );
    const own = list.own.find((s) => s.id === id)!;
    const things = inside(own);
    return (
      <Section {...box} key={id} name={own.name} count={things.length} open={folds[id] ?? true}>
        {things.map((t) => line(t.kind, t.id, t.name, t.hue))}
        {!things.length && <p className="bare">Nothing here yet</p>}
      </Section>
    );
  };

  const shown = list.sections.filter((id) => !list.off.includes(id));
  // Tags stay in sight under the long list of folders, unless you moved them up.
  const last = shown.at(-1) === 'tags' ? shown.pop() : undefined;

  return (
    <>
      <SpaceMenu className="ws">
        <Sign hue={space.hue} />
        <span className="grow">
          <b className="cut" dir="auto">
            {space.name}
          </b>
          <small>Zuno Docs</small>
        </span>
        <Icon name="chevrons-up-down" />
      </SpaceMenu>
      <div className="find">
        <button type="button" className="input" onClick={onSearch}>
          <Icon name="search" />
          <span className="grow">Search</span>
          {keysOf('search') && <span className="kbd">{capsOf(keysOf('search')).join(' ')}</span>}
        </button>
        <button
          type="button"
          className="btn outline icon"
          aria-label="New document"
          title={hint('New document', 'new')}
          onClick={() => newDoc()}
        >
          <Icon name="square-pen" />
        </button>
      </div>
      <div className="side-s">
        <Rows>
          {(row, id) => (
            <Row key={id} href={row.href} on={here === id} mark={<Icon name={row.icon} />}>
              {row.name}
            </Row>
          )}
        </Rows>
        {shown.map(section)}
      </div>
      {last && section(last)}
      <Low route={route} />
      <div className="me">
        <YouMenu className="me-b">
          <Avatar {...you} size={28} />
          <Who />
        </YouMenu>
        <ThemeButton />
      </div>
    </>
  );
}

type Top = { name: string; icon: IconName; href: string };
/** The lines at the very top, by the name your list knows them by. */
export const tops: Record<string, Top> = {
  recents: { name: 'Recents', icon: 'clock', href: to.recents },
  inbox: { name: 'Inbox', icon: 'inbox', href: to.inbox },
  assets: { name: 'Assets', icon: 'images', href: to.assets },
};
function Rows({ children }: { children: (row: Top, id: string) => ReactNode }) {
  const list = useLibrary((l) => l.list);
  const rows = list.rows.filter((id) => !list.off.includes(id));
  return rows.length ? <div className="nav">{rows.map((id) => children(tops[id], id))}</div> : null;
}

/** Always there, whatever your list shows, so nobody loses the way to them. */
const Low = ({ route }: { route: Route }) => (
  <div className="nav low">
    <Row href={to.bin} on={route.name === 'bin'} mark={<Icon name="trash-2" />}>
      Recycle Bin
    </Row>
    <Row href={to.settings()} on={route.name === 'settings'} mark={<Icon name="settings" />}>
      Settings
    </Row>
  </div>
);

const Turn = ({ open }: { open: boolean }) => (
  <motion.span className="turn" initial={false} animate={{ rotate: open ? 90 : 0 }} transition={spring}>
    <Icon name="chevron-right" size={14} />
  </motion.span>
);

type BranchProps = {
  on: boolean;
  href: string;
  mark: ReactNode;
  name: string;
  open: boolean;
  onFlip: () => void;
  menu?: ReactNode;
  drop?: ReturnType<typeof dropThing>;
  children: ReactNode;
};
/** A line that holds others: a folder, or a document with pages inside. Its name opens it, the arrow folds it. */
const Branch = ({ on, href, mark, name, open, onFlip, menu, drop, children }: BranchProps) => (
  <div>
    <div className={`ni fr ${on ? 'on' : ''}`} {...drop}>
      <a className="go" href={href} aria-current={on ? 'page' : undefined}>
        {mark}
        <span className="grow cut" dir="auto" lang={langOf(name)}>
          {name}
        </span>
      </a>
      {menu}
      <button
        type="button"
        className="flip"
        aria-expanded={open}
        aria-label={`${open ? 'Fold' : 'Unfold'} ${name}`}
        title={open ? 'Fold' : 'Unfold'}
        onClick={onFlip}
      >
        <Turn open={open} />
      </button>
    </div>
    <Fold open={open} className="sub">
      {children}
    </Fold>
  </div>
);

type SectionProps = {
  id: string;
  name: string;
  count: number;
  open: boolean;
  onFlip: (id: string, open: boolean) => void;
  extra?: ReactNode;
  drop?: ReturnType<typeof dropThing>;
  children: ReactNode;
};
const Section = ({ id, name, count, open, onFlip, extra, drop, children }: SectionProps) => (
  <div className="sect">
    <div className="nav-l" {...drop}>
      <button type="button" aria-expanded={open} onClick={() => onFlip(id, open)}>
        <span className="cut" dir="auto">
          {name}
        </span>
        <Turn open={open} />
        {!open && <small className="num">{count}</small>}
      </button>
      {open && extra}
    </div>
    <Fold open={open} className="nav">
      {children}
    </Fold>
  </div>
);

type RowProps = { mark: ReactNode; children: string; href: string; on?: boolean; lang?: string; menu?: ReactNode };
const Row = ({ mark, children, href, on, lang, menu }: RowProps) => {
  const look = `ni ${on ? 'on' : ''}`;
  const link = (
    <a href={href} className={menu ? 'go' : look} aria-current={on ? 'page' : undefined}>
      {mark}
      <span className="grow cut" dir="auto" lang={lang}>
        {children}
      </span>
    </a>
  );
  if (!menu) return link;
  return (
    <div className={`${look} fr`}>
      {link}
      {menu}
    </div>
  );
};

function Rail({ route, onSearch, onOpen }: Props) {
  const list = useLibrary((l) => l.list);
  const space = useLibrary((l) => l.space);
  const you = useLibrary((l) => l.people[me]);
  useKeys();
  const link = (icon: IconName, label: string, href: string, name: string) => (
    <a
      key={name}
      className={`btn ghost icon ${route.name === name ? 'on' : ''}`}
      href={href}
      aria-label={label}
      title={label}
      aria-current={route.name === name ? 'page' : undefined}
    >
      <Icon name={icon} />
    </a>
  );
  const button = (icon: IconName, label: string, title: string, onClick: () => void) => (
    <button key={label} type="button" className="btn ghost icon" aria-label={label} title={title} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
  return (
    <>
      <SpaceMenu className="ws-r">
        <Sign hue={space.hue} />
      </SpaceMenu>
      {button('search', 'Search', hint('Search', 'search'), onSearch)}
      {button('square-pen', 'New document', hint('New document', 'new'), () => newDoc())}
      <span className="vsep" />
      <Rows>{(row, id) => link(row.icon, row.name, row.href, id)}</Rows>
      {!list.off.includes('starred') && link('star', 'Starred', to.starred, 'starred')}
      {!list.off.includes('folders') && button('folder', 'Folders', 'Folders', onOpen)}
      <span className="grow" />
      {link('trash-2', 'Recycle Bin', to.bin, 'bin')}
      {link('settings', 'Settings', to.settings(), 'settings')}
      <ThemeButton />
      <YouMenu className="me-r">
        <Avatar {...you} size={28} />
      </YouMenu>
    </>
  );
}

function ThemeButton() {
  const { dark } = useLook();
  useKeys();
  const label = dark ? 'Use the light theme' : 'Use the dark theme';
  return (
    <button
      type="button"
      className="btn ghost icon"
      aria-label={label}
      title={hint(label, 'theme')}
      onClick={(e) => flipTheme(e.currentTarget)}
    >
      <motion.span key={label} className="spin" initial={{ rotate: -90, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={bouncy}>
        <Icon name={dark ? 'sun' : 'moon'} />
      </motion.span>
    </button>
  );
}
