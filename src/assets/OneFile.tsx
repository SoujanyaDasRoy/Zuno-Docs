import { useState, type ComponentType, type ReactNode } from 'react';
import { by } from '../library/activity.ts';
import { describe, kindOf, opensAs, renamed, usedIn, viewType, type Asset } from '../library/files.ts';
import { changeFile, library, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { hand, openFile } from '../library/takeout.ts';
import { count, langOf, sizeOf } from '../library/text.ts';
import type { Fact } from '../library/types.ts';
import { ago, date, daysLeft } from '../library/when.ts';
import { ask } from '../ui/Ask.tsx';
import { Given } from '../ui/bits.tsx';
import { clock } from '../ui/clock.ts';
import { fileKinds, KindMark, type FileKind } from '../ui/FileArt.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { usePlayer } from '../ui/player.ts';
import { beside, listed, view } from './list.ts';
import { Look, useAddress, type Found } from './Look.tsx';
import { Notes } from './Notes.tsx';
import { UsedIn } from './UsedIn.tsx';
import './assets.css';

type Props = {
  file: Asset;
  phone: boolean;
  /** The button that opens and closes the sidebar. */
  toggle: ReactNode;
  /** Shows and changes facts of your own. */
  Facts: ComponentType<{ facts?: Fact[]; change: (to: (facts: Fact[]) => Fact[]) => void }>;
  /** Asks which document it should go in. */
  onUse: (file: Asset) => void;
  /** Makes a document from it. */
  onOpen: (file: Asset) => void;
  onBin: (file: Asset) => void;
  onPutBack: (file: Asset) => void;
  onErase: (file: Asset) => void;
  onBack: () => void;
};

/** One file, close up: what it is, what you say about it, and which documents show it. */
export function OneFile({ file, phone, toggle, Facts, onUse, onOpen, onBin, onPutBack, onErase, onBack }: Props) {
  const docs = useLibrary((l) => l.docs);
  const files = useLibrary((l) => l.files);
  const stuck = useLibrary((l) => l.stuck.has('shelves'));
  const now = view.use();
  const [found, setFound] = useState<Found>({});
  const url = useAddress(file);
  const kind = kindOf(file);
  const player = usePlayer(kind === 'sound' ? url : '');
  const places = usedIn(file.id, docs);
  const [before, after] = beside(listed(files, docs, now), file.id);
  const { hue } = fileKinds[kind];

  const added = `Added ${ago(file.added)}${file.by ? ` ${by(file.by)}` : ''}`;
  const download = () => hand(file.file, file.name);
  const rename = () =>
    ask({
      title: 'Rename this file',
      label: 'File name',
      value: file.name,
      check: (name) => !name && 'Give the file a name first.',
      button: 'Rename',
      done: (name) => changeFile(file.id, { name: renamed(name, file.name) }),
    });
  const more: MenuItem[] = [
    { text: 'Rename', icon: 'pencil', pick: rename },
    ...(opensAs(file) ? [{ text: 'Make a document from it', icon: 'file-plus' as const, pick: () => onOpen(file) }] : []),
    ...(viewType(file) ? [{ text: 'Open in a new tab', icon: 'arrow-up-right' as const, pick: () => openFile(file) }] : []),
    'line',
    { text: 'Move to Recycle Bin', icon: 'trash-2', red: true, pick: () => onBin(file) },
  ];
  const tools = (
    <>
      <button type="button" className={phone ? 'btn icon' : 'btn ghost icon'} aria-label="Download" title="Download" onClick={download}>
        <Icon name="download" size={phone ? 20 : 16} />
      </button>
      {!file.binned && (
        <Menu label="More for this file" className={phone ? 'btn icon' : 'btn ghost icon'} items={more}>
          <Icon name="ellipsis" size={phone ? 20 : 16} />
        </Menu>
      )}
    </>
  );
  const use = (
    <button type="button" className="btn primary" onClick={() => onUse(file)}>
      Put in a document
    </button>
  );
  const wayBack = (
    <>
      <button type="button" className="btn primary" onClick={() => onPutBack(file)}>
        <Icon name="rotate-ccw" />
        Put it back
      </button>
      <button type="button" className="btn outline red" onClick={() => onErase(file)}>
        Delete for good
      </button>
    </>
  );

  const length = kind === 'sound' ? player.long : found.long;
  /** What the browser finds out when it opens the file. Left out until it did, and where a file has no such thing. */
  const measured = (kinds: FileKind[], value: string | undefined | false) =>
    !kinds.includes(kind) ? undefined : found.bad || player.broken ? false : value || undefined;
  const about = (
    <>
      <section>
        <h2>Added by you</h2>
        <fieldset disabled={!!file.binned}>
          <Notes file={file} />
          <Facts facts={file.facts} change={(to) => changeFile(file.id, { facts: to(library().files.get(file.id)?.facts ?? []) })} />
        </fieldset>
      </section>
      <Given
        title="In the file itself"
        rows={[
          ['Kind', describe(file)],
          ['Size', sizeOf(file.file.size)],
          ['Width, height', measured(['picture', 'video'], !!found.wide && `${found.wide.toLocaleString()} × ${found.high!.toLocaleString()}`)],
          ['Length', measured(['sound', 'video'], Number.isFinite(length) && clock(length!))],
          ['Last changed', file.changed ? date(file.changed) : 'Not in the file'],
        ]}
      >
        <p>Zuno shows these. It never changes them.</p>
      </Given>
      <section>
        <h2>{places.length ? `Used in ${count(places.length, 'document')}` : 'Not used in a document yet'}</h2>
        <UsedIn places={places} />
      </section>
    </>
  );
  const bin = file.binned && (
    <section className="binbar band graph place c-grey">
      <span className="crest">
        <Icon name="trash-2" size={phone ? 20 : 24} />
      </span>
      <div className="grow">
        <b className="h">{count(daysLeft(file.binned), 'day')} left in the Recycle Bin</b>
        <p>You can look at it. To use it again, put it back.</p>
      </div>
      {!phone && wayBack}
    </section>
  );
  const big = (
    <>
      <Look key={file.id} file={file} url={url} found={found} onFound={setFound} onOpen={file.binned ? undefined : onOpen} player={player} />
      {kind === 'sound' && <audio {...player.audio} />}
    </>
  );

  if (phone)
    return (
      <>
        <header className="ph-bar">
          <button type="button" className="btn icon" aria-label="Back" onClick={onBack}>
            <Icon name="chevron-left" size={24} />
          </button>
          <div className="t1">
            <b className="cut" dir="auto" lang={langOf(file.name)}>
              {file.name}
            </b>
            <small className="cut">{stuck ? 'Not saved' : added}</small>
          </div>
          {tools}
        </header>
        {bin}
        <main tabIndex={-1} className="ph-s one-f">
          <div className={`lay graph c-${hue}`}>{big}</div>
          {about}
        </main>
        <div className={file.binned ? 'duo' : 'duo one'}>{file.binned ? wayBack : use}</div>
      </>
    );

  return (
    <>
      <header className="bar two">
        <div>
          {toggle}
          <nav className="crumb" aria-label="Location">
            <a href={file.binned ? to.bin : to.assets}>
              <Icon name={file.binned ? 'trash-2' : 'images'} />
              {file.binned ? 'Recycle Bin' : 'Assets'}
            </a>
            <Icon name="chevron-right" size={14} />
            <b className="cut" dir="auto" lang={langOf(file.name)}>
              {file.name}
            </b>
          </nav>
          <span className={`state ${stuck ? 'bad' : ''}`} role="status" title={stuck ? 'Zuno keeps trying to save' : 'Saved in this browser, on this device'}>
            <Icon name={stuck ? 'triangle-alert' : 'circle-check'} />
            <span>{stuck ? 'Not saved' : 'Saved'}</span>
          </span>
        </div>
        <div>
          {tools}
          {!file.binned && use}
        </div>
      </header>
      {bin}
      <main tabIndex={-1} className="desk-2">
        <div className={`lay graph c-${hue}`}>
          {before && (
            <a className="btn outline icon" href={to.asset(before.id)} aria-label={`Previous file, ${before.name}`} title="Previous file">
              <Icon name="chevron-left" />
            </a>
          )}
          {big}
          {after && (
            <a className="btn outline icon after" href={to.asset(after.id)} aria-label={`Next file, ${after.name}`} title="Next file">
              <Icon name="chevron-right" />
            </a>
          )}
        </div>
        <aside className="side-r" aria-label="About this file">
          <div className="named">
            <KindMark kind={kind} big />
            <span className="grow">
              <h1 dir="auto" lang={langOf(file.name)}>
                {file.name}
              </h1>
              <small>{added}</small>
            </span>
            {!file.binned && (
              <button type="button" className="btn ghost icon" aria-label="Rename" title="Rename" onClick={rename}>
                <Icon name="pencil" />
              </button>
            )}
          </div>
          {about}
        </aside>
      </main>
    </>
  );
}
