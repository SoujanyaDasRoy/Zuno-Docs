import { MotionConfig, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Assets } from '../assets/Assets.tsx';
import { Binned } from '../assets/Binned.tsx';
import { OneFile } from '../assets/OneFile.tsx';
import { Picker } from '../assets/Picker.tsx';
import { Home, type Place } from '../home/Home.tsx';
import { Preview } from '../home/Preview.tsx';
import { Templates } from '../home/Templates.tsx';
import type { Asset } from '../library/files.ts';
import { clearExamples, copyVersion, duplicate, library, movedOn, nameOf, save, useLibrary } from '../library/library.ts';
import { docIn, to } from '../library/links.ts';
import { me } from '../library/people.ts';
import { isLive } from '../library/places.ts';
import { count } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { Search, type Action, type Page } from '../search/Search.tsx';
import { pages } from '../settings/pages.ts';
import { Settings } from '../settings/Settings.tsx';
import { Share } from '../share/Share.tsx';
import { Asker } from '../ui/Ask.tsx';
import { Avatar, Sign, strip } from '../ui/bits.tsx';
import { usePhone, useMedia, useStored } from '../ui/hooks.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { hint, isAnywhere, pressed, useKeys } from '../ui/keys.ts';
import { flipTheme, useLook } from '../ui/look.ts';
import { spring } from '../ui/motion.ts';
import { toast, Toaster } from '../ui/Toast.tsx';
import {
  addFiles,
  binDoc,
  downloadAll,
  emptyTheBin,
  eraseFileForGood,
  eraseForGood,
  newDoc,
  newFolder,
  newFromMarkdown,
  openFiles,
  openKept,
  putBack,
  putFileBack,
  putFileIn,
  putIn,
  throwFile,
} from './actions.ts';
import { Catch } from './Catch.tsx';
import { Door } from './Door.tsx';
import { Facts } from './Facts.tsx';
import { Guard } from './Guard.tsx';
import { Inbox } from './Inbox.tsx';
import { Lost } from './Lost.tsx';
import { More, SpaceMenu, YouMenu } from './menus.tsx';
import { Mine } from './Mine.tsx';
import { move, MoveDialog } from './MoveDialog.tsx';
import { Notice } from './Notice.tsx';
import { back, go, goInstead, useRoute, type Route } from './route.ts';
import { Sidebar } from './Sidebar.tsx';
import { nameTemplate, TemplateDialog } from './TemplateDialog.tsx';
import { showAround, Tour } from './Tour.tsx';
import { Welcome } from './Welcome.tsx';

const loadEditor = () => import('../editor/Editor.tsx');
const Editor = lazy(loadEditor);
const loadHistory = () => import('../editor/History.tsx');
const History = lazy(loadHistory);
const Compare = lazy(() => import('../editor/Compare.tsx'));

/** The pages that search can take you to. */
const places: Page[] = [
  { name: 'Recents', icon: 'clock', href: to.recents, words: 'home start' },
  { name: 'Inbox', icon: 'inbox', href: to.inbox, words: 'waiting two versions replies' },
  { name: 'Assets', icon: 'images', href: to.assets, words: 'files pictures photos library' },
  { name: 'Starred', icon: 'star', href: to.starred, words: 'favourites' },
  { name: 'Templates', icon: 'layout-template', href: to.templates, words: 'start from letter minutes plan' },
  { name: 'Recycle Bin', icon: 'trash-2', href: to.bin, words: 'deleted' },
  ...pages.map(({ id, ...page }) => ({ ...page, href: to.settings(id), part: 'Settings' })),
];

export function App() {
  const state = useLibrary((l) => l.state);
  const signedIn = useLibrary((l) => l.account);
  const route = useRoute();
  const doc = useLibrary((l) => (route.name === 'doc' ? l.docs.get(route.id) : undefined));
  /** The document whose old versions show. */
  const old = useLibrary((l) => (route.name === 'versions' ? l.docs.get(route.id) : undefined));
  /** The second version of a document, when you choose between two. */
  const second = useLibrary((l) => (route.name === 'compare' ? l.docs.get(route.id) : undefined));
  // An address can be wrong, or point to something that was deleted for good.
  const lost = useLibrary(
    (l) =>
      route.name === 'lost' ||
      ((route.name === 'doc' || route.name === 'versions') && !l.docs.has(route.id)) ||
      (route.name === 'compare' && !l.docs.has(l.docs.get(route.id)?.twin ?? '')) ||
      (route.name === 'asset' && !l.files.has(route.id)) ||
      (route.name === 'folder' && !l.folders.some((f) => f.id === route.id)) ||
      (route.name === 'tag' && !l.tags.some((t) => t.id === route.id)),
  );
  const file = useLibrary((l) => (route.name === 'asset' ? l.files.get(route.id) : undefined));
  const split = useLibrary((l) => l.split);
  const space = useLibrary((l) => l.space);
  const you = useLibrary((l) => l.people[me]);
  const phone = usePhone();
  const roomy = useMedia(['doc', 'versions', 'compare', 'asset'].includes(route.name) ? '(min-width: 1281px)' : '(min-width: 1101px)');
  const [side, setSide] = useStored<boolean | null>('sidebar', null);
  const [finding, setFinding] = useState(false);
  const [sharing, setSharing] = useState<Doc | null>(null);
  /** The file you are choosing a document for. */
  const [using, setUsing] = useState<Asset | null>(null);
  /** Whether you are choosing a document to make a template of. */
  const [making, setMaking] = useState(false);
  const { dark } = useLook();
  useKeys();
  const changing = route.name === 'sidebar';
  /** The templates lie on top of Recents. */
  const under: Route = route.name === 'templates' ? { name: 'recents' } : route;
  const open = changing || (side ?? roomy);

  // The editor is the biggest part of the app. Home opens without waiting for it, then fetches it while nothing else happens.
  useEffect(() => void setTimeout(() => Promise.all([loadEditor(), loadHistory()]).catch(() => {}), 300), []);

  const run = useRef<Record<string, () => void>>({});
  run.current = {
    search: () => setFinding(true),
    new: () => newDoc(),
    sidebar: () => !phone && !changing && setSide(!open),
    theme: () => flipTheme(),
  };
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const id = pressed(e);
      if (!id || !isAnywhere(id)) return;
      // Many of these keys also do something in the browser, so take them even when a window is open and nothing happens.
      e.preventDefault();
      if (!document.querySelector('dialog[open]')) run.current[id]();
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, []);

  // Another tab changed this document at the same moment. Its version stays there, and this tab carries on in a copy.
  useEffect(() => {
    if (!split) return;
    if (route.name === 'doc' && route.id === split.from) go(to.doc(split.copy));
    else {
      movedOn();
      // In that copy, a line at the top says it.
      if (route.name === 'doc' && route.id === split.copy) return;
      toast('This document was changed in another tab too, so Zuno kept both versions.', 'Compare them', () => go(to.compare(split.copy)));
    }
  }, [split, route]);

  const inside = state === 'open' && !!signedIn;
  useEffect(() => {
    const gone = inside && clearExamples();
    if (gone) toast(`${count(gone.count, 'example')} went to the Recycle Bin, so you start clean.`, 'Undo', gone.undo);
  }, [inside]);

  if (state === 'opening') return null;
  if (state === 'blocked')
    return (
      <main className="halt">
        <h1 className="h">Zuno can’t save here</h1>
        <p className="mut">
          This browser is blocking storage, often because of a private window or a strict privacy setting. Zuno won’t open until it can keep
          what you write.
        </p>
        <button type="button" className="btn primary" onClick={() => location.reload()}>
          Try again
        </button>
      </main>
    );
  // Until Zuno's server has said who you are, there is nothing to show yet.
  if (signedIn === undefined) return null;
  if (!signedIn) return <Door />;
  if (state === 'new') return <Welcome />;

  const other = doc?.view === 'pages' ? 'canvas' : 'pages';
  const actions: Action[] = [
    { name: 'New document', icon: 'square-pen', names: true, run: (name) => newDoc({ title: name }) },
    { name: 'New folder', icon: 'folder-plus', run: () => newFolder() },
    ...(doc
      ? [
          {
            name: `Show this document as ${other === 'pages' ? 'Pages' : 'Canvas'}`,
            icon: other === 'pages' ? ('files' as const) : ('scroll-text' as const),
            run: () => save(doc.id, { view: other }),
          },
        ]
      : []),
    ...(doc && isLive(doc) ? [{ name: 'Share this document', icon: 'user-plus' as const, run: () => setSharing(doc) }] : []),
    { name: dark ? 'Use the light theme' : 'Use the dark theme', icon: dark ? 'sun' : 'moon', run: () => flipTheme() },
    { name: 'Take the tour', icon: 'map-pin', run: showAround },
  ];
  const sideName = open ? 'Hide the sidebar' : 'Show the sidebar';
  const toggle = phone ? null : (
    <button
      type="button"
      className="btn ghost icon"
      aria-label={sideName}
      title={hint(sideName, 'sidebar')}
      disabled={changing}
      onClick={() => setSide(!open)}
    >
      <Icon name="panel-left" />
    </button>
  );
  const find = () => setFinding(true);
  const moveDoc = (d: Doc) => move('doc', d.id);

  // The top of a phone.
  const workspace = (
    <SpaceMenu className="grow where">
      <span className="cut" dir="auto">
        {space.name}
      </span>
      <Icon name="chevrons-up-down" />
    </SpaceMenu>
  );
  const account = (
    <>
      <a className="btn icon" aria-label="Inbox" href={to.inbox}>
        <Icon name="inbox" size={22} />
      </a>
      <YouMenu className="btn icon">
        <Avatar {...you} size={32} />
      </YouMenu>
    </>
  );

  const barFor = (name: string) =>
    phone ? (
      <header className={`ph-bar ${strip(space.hue)}`}>
        <Sign hue={space.hue} />
        {workspace}
        {account}
      </header>
    ) : (
      <header className="bar two">
        <div>
          {toggle}
          <nav className="crumb" aria-label="Location">
            <b>{name}</b>
          </nav>
        </div>
      </header>
    );

  const page = lost ? (
    <Lost onSearch={find} bar={barFor('Not found')} />
  ) : route.name === 'inbox' ? (
    <Inbox bar={barFor('Inbox')} />
  ) : route.name === 'doc' ? (
    <Editor
      key={route.id}
      doc={doc!}
      phone={phone}
      toggle={toggle}
      Facts={Facts}
      Preview={Preview}
      onShare={setSharing}
      onMove={moveDoc}
      onBin={binDoc}
      onPutBack={putBack}
      onErase={eraseForGood}
      onDuplicate={(d) => go(to.doc(duplicate(d).id))}
      onTemplate={nameTemplate}
      onBack={() => back(doc!.binned ? to.bin : doc!.template ? to.templates : to.recents)}
    />
  ) : route.name === 'versions' ? (
    <History
      key={route.id}
      doc={old!}
      phone={phone}
      onCopy={(version) => go(to.doc(copyVersion(old!, version).id))}
      onBack={() => back(to.doc(route.id))}
    />
  ) : route.name === 'compare' ? (
    <Compare key={route.id} second={second!} phone={phone} onDone={(id) => goInstead(to.doc(id))} onBack={() => back(to.doc(route.id))} />
  ) : route.name === 'settings' ? (
    <Settings page={route.page} phone={phone} toggle={toggle} onDownload={downloadAll} />
  ) : route.name === 'assets' ? (
    <Assets
      phone={phone}
      toggle={toggle}
      workspace={workspace}
      account={account}
      onAdd={addFiles}
      onUse={setUsing}
      onOpen={openKept}
      onBin={throwFile}
    />
  ) : route.name === 'asset' ? (
    <OneFile
      key={route.id}
      file={file!}
      phone={phone}
      toggle={toggle}
      Facts={Facts}
      onUse={setUsing}
      onOpen={openKept}
      onBin={throwFile}
      onPutBack={putFileBack}
      onErase={eraseFileForGood}
      onBack={() => back(file!.binned ? to.bin : to.assets)}
    />
  ) : changing && phone ? (
    <Mine />
  ) : (
    <Home
      place={['sidebar', 'templates', 'lost'].includes(route.name) ? { name: 'recents' } : (route as Place)}
      phone={phone}
      toggle={toggle}
      workspace={workspace}
      account={account}
      Files={BinnedFiles}
      More={More}
      onNew={newDoc}
      onOpen={openFiles}
      onMarkdown={newFromMarkdown}
      onNewFolder={() => newFolder()}
      onSearch={find}
      onMove={moveDoc}
      onPut={putIn}
      onBin={binDoc}
      onPutBack={putBack}
      onEmptyBin={emptyTheBin}
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="shell">
        {!phone && (
          <>
            <button
              type="button"
              className="btn primary skip"
              onClick={() => document.querySelector<HTMLElement>('.ProseMirror, main')?.focus()}
            >
              Skip to the page
            </button>
            <Sidebar open={open} onOpen={() => setSide(true)} route={under} onSearch={find} />
          </>
        )}
        <div className="panel" inert={changing && !phone}>
          <Notice />
          <Guard at={location.hash}>
            <Suspense>{page}</Suspense>
          </Guard>
          {changing && !phone && <div className="hush" />}
          <Catch
            way={['assets', 'asset'].includes(route.name) ? 'add' : ['doc', 'versions', 'compare', 'settings'].includes(route.name) ? undefined : 'open'}
            onDrop={(files) => void (route.name === 'assets' || route.name === 'asset' ? addFiles(files) : openFiles(files, route.name === 'folder' ? route.id : null))}
          />
        </div>
        {phone && (lost || !['doc', 'versions', 'compare', 'asset', 'settings', 'sidebar'].includes(route.name)) && <Tabs route={under} lost={lost} />}
        <Tour />
      </div>
      <Search open={finding} onClose={() => setFinding(false)} actions={actions} pages={places} phone={phone} />
      <Search
        open={!!using}
        onClose={() => setUsing(null)}
        label={`Put “${using?.name}” in a document`}
        docsOnly
        onPick={(address) => void putFileIn(using!, docIn(address))}
        actions={[{ name: 'New document', icon: 'square-pen', names: true, run: (title) => void putFileIn(using!, '', title) }]}
        phone={phone}
      />
      <Templates
        open={route.name === 'templates'}
        phone={phone}
        onClose={() => back(to.recents)}
        onNew={(from) => newDoc(from, goInstead)}
        onMake={() => setMaking(true)}
        onRename={nameTemplate}
        onChange={(d) => go(to.doc(d.id))}
        onCopy={duplicate}
        onBin={binDoc}
      />
      <Search
        open={making}
        onClose={() => setMaking(false)}
        label="Make a template from a document"
        docsOnly
        onPick={(address) => {
          setMaking(false);
          nameTemplate(library().docs.get(docIn(address)!)!);
        }}
        phone={phone}
      />
      <TemplateDialog phone={phone} />
      <Picker phone={phone} />
      <Share doc={sharing} onClose={() => setSharing(null)} phone={phone} />
      <MoveDialog phone={phone} />
      <Asker />
      <Toaster />
      <title>{[doc ? nameOf(doc) : old ? `Version history of ${nameOf(old)}` : file?.name, 'Zuno Docs'].filter(Boolean).join(' | ')}</title>
    </MotionConfig>
  );
}

const BinnedFiles = ({ phone }: { phone: boolean }) => <Binned phone={phone} onPutBack={putFileBack} />;

function Tabs({ route, lost }: { route: Route; lost: boolean }) {
  const now = lost ? '' : ['folder', 'tag', 'bin'].includes(route.name) ? 'folders' : route.name;
  const tab = (icon: IconName, text: string, name: Route['name'], href: string) => (
    <a href={href} aria-current={now === name ? 'page' : undefined}>
      <span className="tab-i">
        {now === name && <motion.span layoutId="tab" className="tab-on" transition={spring} />}
        <Icon name={icon} size={22} />
      </span>
      {text}
    </a>
  );
  return (
    <nav className="tabs" aria-label="Main">
      {tab('clock', 'Recents', 'recents', to.recents)}
      {tab('folder', 'Folders', 'folders', to.folders)}
      <button
        type="button"
        className="btn primary icon"
        aria-label="New document"
        onClick={() => newDoc(route.name === 'folder' && !lost ? { folder: route.id } : {})}
      >
        <Icon name="plus" size={24} />
      </button>
      {tab('star', 'Starred', 'starred', to.starred)}
      {tab('images', 'Assets', 'assets', to.assets)}
    </nav>
  );
}
