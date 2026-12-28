import { useEffect, useRef, useState, type ReactNode } from 'react';
import { branch } from '../library/folders.ts';
import { nameOf, useLibrary } from '../library/library.ts';
import { canGoIn, childrenOf, folderOf, isLive, isRightIn, parentOf, pathOf } from '../library/places.ts';
import { wordsIn } from '../library/search.ts';
import { langOf } from '../library/text.ts';
import type { Doc, Folder } from '../library/types.ts';
import { FolderMark } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { first, Modal } from '../ui/Modal.tsx';
import { shared } from '../ui/shared.ts';
import { moveDoc, moveFolder, type Spot } from './actions.ts';

const moving = shared<{ kind: 'doc' | 'folder'; id: string } | null>(null);
/** Asks where a document or a folder should go. */
export const move = (kind: 'doc' | 'folder', id: string) => moving.set({ kind, id });

export function MoveDialog({ phone }: { phone: boolean }) {
  const now = moving.use();
  const doc = useLibrary((l) => (now?.kind === 'doc' ? l.docs.get(now.id) : undefined));
  const folder = useLibrary((l) => (now?.kind === 'folder' ? l.folders.find((f) => f.id === now.id) : undefined));
  const close = () => moving.set(null);
  return (
    <Modal open={!!(doc || folder)} onClose={close} label={`Move “${doc ? nameOf(doc) : folder?.name}”`} className="dlg" sheet={phone}>
      {(doc || folder) && <Places doc={doc} folder={folder} phone={phone} onClose={close} />}
    </Modal>
  );
}

const byName = (a: Doc, b: Doc) => nameOf(a).localeCompare(nameOf(b));

type PlacesProps = { doc?: Doc; folder?: Folder; phone: boolean; onClose: () => void };
/** Every folder, and for a document every other document too. What you pick opens, so its insides show only then. */
function Places({ doc, folder, phone, onClose }: PlacesProps) {
  const all = useLibrary((l) => l);
  const { docs, folders } = all;
  const host = doc && parentOf(doc, docs);
  const home: Spot = host ? { parent: host.id } : { folder: (doc ? folderOf(doc, all)?.id : folder!.parent) ?? null };
  const [spot, setSpot] = useState(home);
  const [query, setQuery] = useState('');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => void list.current!.querySelector('.on')?.scrollIntoView({ block: 'center' }), []);

  /** What you picked, and everything it is inside of. */
  const trail = new Set<string>();
  const into = docs.get(spot.parent ?? '');
  for (const d of into ? [into, ...pathOf(into, docs)] : []) trail.add(d.id);
  let up = into ? folderOf(into, all) : folders.find((f) => f.id === spot.folder);
  for (; up && !trail.has(up.id); up = folders.find((f) => f.id === up!.parent)) trail.add(up.id);

  /** A folder can't go inside itself, nor inside a folder that is in it. The same goes for a document and its pages. */
  const itself = folder && branch(folders, folder.id);
  const open = (to: Spot) => !(to.parent ? !canGoIn(doc!.id, to.parent, docs) : !!to.folder && itself?.has(to.folder));
  const same = (a: Spot, b: Spot) => a.parent === b.parent && a.folder === b.folder;

  const row = (to: Spot, name: string, mark: ReactNode, deep: number, where?: string) => (
    <button
      key={to.parent ?? to.folder ?? ''}
      type="button"
      className={`mi ${same(to, spot) ? 'on' : ''}`}
      aria-pressed={same(to, spot)}
      disabled={!open(to)}
      style={{ paddingInlineStart: 8 + deep * 26 }}
      onClick={() => setSpot(to)}
    >
      {mark}
      <span className="grow cut" dir="auto" lang={langOf(name)}>
        {name}
      </span>
      {(to.parent ?? to.folder) === (doc ?? folder)!.id ? <small>This one</small> : where && <small className="cut">{where}</small>}
      {same(to, spot) && <Icon name="check" />}
    </button>
  );
  const page = (d: Doc, deep: number, where?: string) => row({ parent: d.id }, nameOf(d), <Icon name="file-text" />, deep, where);
  const shelf = (f: Folder, deep: number, where?: string) => row({ folder: f.id }, f.name, <FolderMark hue={f.hue} open={!where && trail.has(f.id)} />, deep, where);

  const live = doc ? [...docs.values()].filter(isLive).sort(byName) : [];
  const pages = (some: Doc[], deep: number): ReactNode =>
    some.map((d) => [page(d, deep), trail.has(d.id) && pages(childrenOf(d.id, docs).filter(isLive), deep + 1)]);
  const level = (parent: string | null, deep: number): ReactNode => [
    folders.filter((f) => f.parent === parent).map((f) => [shelf(f, deep), trail.has(f.id) && level(f.id, deep + 1)]),
    pages(live.filter((d) => isRightIn(parent, d, all)), deep),
  ];

  const find = (text: string) => {
    const words = wordsIn(text);
    const has = (name: string) => words.length > 0 && words.every((w) => name.toLowerCase().includes(w));
    return { folders: folders.filter((f) => has(f.name)), docs: live.filter((d) => has(nameOf(d))) };
  };
  const found = find(query);
  const type = (text: string) => {
    setQuery(text);
    // The first one that will do, so that Enter is enough.
    const hits = find(text);
    const spots: Spot[] = [...hits.folders.map((f) => ({ folder: f.id })), ...hits.docs.map((d) => ({ parent: d.id }))];
    setSpot(spots.find(open) ?? home);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onClose();
        if (doc) moveDoc(doc.id, spot);
        else moveFolder(folder!.id, spot.folder ?? null);
      }}
    >
      <h2>Move “{doc ? nameOf(doc) : folder!.name}”</h2>
      <div className="input dlg-i">
        <Icon name="search" />
        <input
          ref={phone ? undefined : first}
          aria-label={doc ? 'Find a folder or a document' : 'Find a folder'}
          placeholder={doc ? 'Find a folder or a document' : 'Find a folder'}
          autoComplete="off"
          dir="auto"
          value={query}
          onChange={(e) => type(e.target.value)}
        />
      </div>
      <div className="tree" ref={list} role="group" aria-label="Places">
        {query.trim() ? (
          <>
            {found.folders.map((f) => shelf(f, 0, folders.find((x) => x.id === f.parent)?.name ?? ' '))}
            {found.docs.map((d) => page(d, 0, parentOf(d, docs) ? nameOf(parentOf(d, docs)!) : folderOf(d, all)?.name))}
            {!found.folders.length && !found.docs.length && <p className="bare">Nothing with that name.</p>}
          </>
        ) : (
          <>
            {level(null, 0)}
            {row({ folder: null }, 'Not inside a folder', <Icon name="x" />, 0)}
          </>
        )}
      </div>
      <div className="row dlg-b">
        <button type="button" className="btn outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={same(spot, home)}>
          {spot.parent ? 'Move inside' : 'Move here'}
        </button>
      </div>
    </form>
  );
}
