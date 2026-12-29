import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { clearExamples, clearVersions, eraseAll, useLibrary, weighVersions } from '../library/library.ts';
import { to } from '../library/links.ts';
import { isLive } from '../library/places.ts';
import { untouched } from '../library/sample.ts';
import { count, sizeOf } from '../library/text.ts';
import type { Asset } from '../library/files.ts';
import type { Doc } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { toast } from '../ui/Toast.tsx';

const weigh = (docs: Doc[], files: Asset[] = []) =>
  files.reduce((sum, f) => sum + f.file.size, docs.length ? new Blob([JSON.stringify(docs)]).size : 0);

/** How much room everything takes in this browser. The old versions are counted a moment later than the rest. */
export function useRoom() {
  const docs = useLibrary((l) => l.docs);
  const files = useLibrary((l) => l.files);
  const [versions, setVersions] = useState({ bytes: 0, count: 0, named: 0 });
  const count = () => void weighVersions().then(setVersions);
  useEffect(count, []);
  return useMemo(() => {
    const kept = <T extends { binned?: number }>(all: Iterable<T>, binned = false) => [...all].filter((x) => !!x.binned === binned);
    const [d, f, oldDocs, oldFiles] = [kept(docs.values()), kept(files.values()), kept(docs.values(), true), kept(files.values(), true)];
    const parts = {
      documents: { bytes: weigh(d), count: d.filter(isLive).length },
      files: { bytes: weigh([], f), count: f.length },
      versions,
      bin: { bytes: weigh(oldDocs, oldFiles), count: oldDocs.length + oldFiles.length },
    };
    return { ...parts, total: sizeOf(Object.values(parts).reduce((sum, p) => sum + p.bytes, 0)), again: count };
  }, [docs, files, versions]);
}

export function Data({ onDownload }: { onDownload: () => Promise<void> }) {
  const room = useRoom();
  const docs = useLibrary((l) => l.docs);
  const templates = [...docs.values()].filter((d) => d.template).length;
  const files = useLibrary((l) => l.files.size);
  const folders = useLibrary((l) => l.folders.length);
  const tags = useLibrary((l) => l.tags.length);
  const [busy, setBusy] = useState(false);
  const examples = untouched(docs.values()).length;

  const download = async () => {
    setBusy(true);
    await onDownload();
    setBusy(false);
  };
  const thinOut = () =>
    ask({
      title: 'Delete old versions?',
      text: 'You can’t go back to them any more. The ones with a name stay.',
      button: 'Delete',
      red: true,
      done: () => clearVersions().then(room.again),
    });
  const startAgain = () =>
    ask({
      title: 'Delete everything?',
      text: `${count(docs.size - templates, 'document')}, ${templates ? `${count(templates, 'template')}, ` : ''}${count(files, 'file')}, ${count(folders, 'folder')}, ${count(tags, 'tag')} and your settings leave this browser for good. Zuno has no copy.`,
      first: { button: 'Download it first', run: download },
      button: 'Delete',
      red: true,
      done: async () => {
        await eraseAll();
        location.hash = to.recents;
        location.reload();
      },
    });

  return (
    <div className="data">
      <div className="much">
        <h2 className="h num">{room.total}</h2>
        <p className="mut big">That’s everything you have in Zuno.</p>
      </div>
      <div className="drawer">
        <div className="graph">
          <div className="parts">
            <Part name="Documents" icon="file-text" hue="violet" {...room.documents} thing="document" />
            <Part name="Files" icon="images" hue="orange" {...room.files} thing="file" />
            <Part name="Old versions" icon="history" hue="blue" {...room.versions} thing="version" />
            <Part name="Recycle Bin" icon="trash-2" hue="grey" {...room.bin} thing="thing" />
          </div>
        </div>
        <div className="front">
          <span className="plate">
            <Icon name="laptop" />
            This browser, on this device
          </span>
        </div>
      </div>
      <Safe />
      <Pair
        icon="download"
        hue="blue"
        name="Take everything with you"
        about="One ZIP file with every document, old version and file, in your folders. Other apps can open it."
      >
        <button type="button" className="btn primary" disabled={busy} onClick={() => void download()}>
          {busy ? 'Making the file…' : 'Download everything'}
        </button>
      </Pair>
      {room.versions.count > room.versions.named && (
        <Pair icon="history" hue="violet" name="Make room" about="Deletes the old versions that have no name. Your documents stay as they are.">
          <button type="button" className="btn outline" onClick={thinOut}>
            Delete {count(room.versions.count - room.versions.named, 'old version')}
          </button>
        </Pair>
      )}
      {examples > 0 && (
        <Pair
          icon="eraser"
          hue="yellow"
          name="Clear the examples away"
          about="Removes the documents Zuno started you with. The ones you’ve written in stay."
        >
          <button
            type="button"
            className="btn outline"
            onClick={() => {
              const undo = clearExamples();
              toast(`${count(examples, 'example')} went to the Recycle Bin`, 'Undo', undo);
            }}
          >
            Remove {count(examples, 'example')}
          </button>
        </Pair>
      )}
      <Pair
        icon="trash-2"
        hue="pink"
        name="Start again from nothing"
        about="Deletes every document, file, folder, tag and setting in this browser. This can’t be undone."
      >
        <button type="button" className="btn outline red" onClick={startAgain}>
          Delete everything
        </button>
      </Pair>
    </div>
  );
}

/** What can make all of this disappear, and whether the browser promised not to do it by itself. */
function Safe() {
  const [safe, setSafe] = useState<boolean>();
  useEffect(() => {
    // Only a page with https has this. Without it there is no promise.
    void Promise.resolve(navigator.storage?.persisted?.() ?? false).then(setSafe);
  }, []);
  const promise = async () => {
    const yes = (await navigator.storage?.persist?.()) ?? false;
    setSafe(yes);
    toast(yes ? 'This browser won’t clear Zuno away by itself.' : 'This browser didn’t promise it. Download everything now and then to be safe.');
  };
  return (
    <div className="heed">
      <Icon name="triangle-alert" size={20} />
      <div className="grow">
        <b>Clearing this browser’s data deletes everything here</b>
        <p>Zuno has no copy. Keeping documents in a folder on your computer, or in your own cloud storage, comes later.</p>
        {safe !== undefined && (
          <p>{safe ? 'This browser promised not to clear them away by itself.' : 'If your device runs out of room, this browser may clear them away by itself.'}</p>
        )}
      </div>
      {safe === false && (
        <button type="button" className="btn outline" onClick={() => void promise()}>
          Ask it not to
        </button>
      )}
    </div>
  );
}

type PartProps = { name: string; icon: IconName; hue: string; bytes: number; count: number; thing: string };
/** One folder in the drawer, as wide as the room it takes. */
const Part = ({ name, icon, hue, bytes, count: n, thing }: PartProps) => (
  <div className={`part c-${hue}`} style={{ '--share': bytes } as CSSProperties}>
    <span className="tab">
      <Icon name={icon} size={14} />
      {name}
    </span>
    <b className="num">{sizeOf(bytes)}</b>
    <small>{count(n, thing)}</small>
  </div>
);

type PairProps = { icon: IconName; hue: string; name: string; about: string; children: ReactNode };
export const Pair = ({ icon, hue, name, about, children }: PairProps) => (
  <div className="pair">
    <span className={`tile c-${hue}`}>
      <Icon name={icon} size={20} />
    </span>
    <div className="grow">
      <b>{name}</b>
      <small>{about}</small>
    </div>
    {children}
  </div>
);
