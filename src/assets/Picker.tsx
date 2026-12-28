import { useState } from 'react';
import { describe, findFiles, kindOf, type Asset } from '../library/files.ts';
import { useLibrary } from '../library/library.ts';
import { keepFiles } from '../library/pictures.ts';
import { count, langOf } from '../library/text.ts';
import { Yes } from '../ui/bits.tsx';
import { choose } from '../ui/choose.ts';
import { fileKinds } from '../ui/FileArt.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Modal } from '../ui/Modal.tsx';
import { picking } from '../ui/picks.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { Art } from './Card.tsx';
import './assets.css';

const groups = {
  all: { text: 'All', has: () => true },
  pictures: { text: 'Pictures', has: (f: Asset) => kindOf(f) === 'picture' },
  played: { text: 'Sound and video', has: (f: Asset) => ['sound', 'video'].includes(kindOf(f)) },
  files: { text: 'Files', has: (f: Asset) => !['picture', 'sound', 'video'].includes(kindOf(f)) },
};
type Group = keyof typeof groups;
const names = Object.entries(groups).map(([value, { text }]) => ({ value: value as Group, text }));

/** Picks files for a document: ones you added before, or new ones from this device. */
export function Picker({ phone }: { phone: boolean }) {
  const then = picking.use();
  const close = () => picking.set(null);
  return (
    <Modal open={!!then} onClose={close} label="Add from Assets" className="picks" sheet={phone}>
      {then && <Files phone={phone} onClose={close} onPick={then} />}
    </Modal>
  );
}

const MANY = 60;

function Files({ phone, onClose, onPick }: { phone: boolean; onClose: () => void; onPick: (ids: string[]) => void }) {
  const files = useLibrary((l) => l.files);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [most, setMost] = useState(MANY);
  const live = [...files.values()].filter((f) => !f.binned);
  const shown = findFiles(live, query)
    .map((found) => found.file)
    .filter(groups[group].has);
  // Not from a file that went to the bin in another tab in the meantime.
  const chosen = picked.filter((id) => live.some((f) => f.id === id));

  const done = (ids: string[]) => {
    onClose();
    onPick(ids);
  };
  const fromHere = () =>
    choose(async (some) => {
      const { kept, problem } = await keepFiles(some);
      if (problem) toast(problem);
      if (kept.length) done([...chosen, ...kept.map((f) => f.id)]);
    });
  const add = (
    <button type="button" className="btn primary" disabled={!chosen.length} onClick={() => done(chosen)}>
      {chosen.length ? `Add ${chosen.length}` : 'Add'}
    </button>
  );
  const device = (
    <button type="button" className="btn outline" onClick={fromHere}>
      {!phone && <Icon name="upload" />}
      From this device
    </button>
  );

  return (
    <>
      <header>
        <h2>Add from Assets</h2>
        <button type="button" className="btn ghost icon" aria-label="Close" onClick={onClose}>
          <Icon name="x" size={phone ? 20 : 16} />
        </button>
      </header>
      <div className="row">
        <label className="input grow">
          <Icon name="search" />
          <input type="search" aria-label="Search files" placeholder="Search files" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {phone ? (
          <div className="sorts" role="group" aria-label="Kind">
            {names.map(({ value, text }) => (
              <button key={value} type="button" className="btn outline" aria-pressed={group === value} onClick={() => setGroup(value)}>
                {text}
              </button>
            ))}
          </div>
        ) : (
          <Segmented label="Kind" value={group} options={names} onPick={setGroup} />
        )}
      </div>
      <div className="docs few">
        {shown.slice(0, most).map((file) => {
          const on = chosen.includes(file.id);
          return (
            <button
              key={file.id}
              type="button"
              className={`doc file c-${fileKinds[kindOf(file)].hue}`}
              aria-pressed={on}
              aria-label={`${file.name}, ${describe(file)}`}
              title={file.name}
              onClick={() => setPicked(on ? chosen.filter((id) => id !== file.id) : [...chosen, file.id])}
            >
              <span className="mat graph" />
              <span className="doc-p">
                <Art file={file} />
              </span>
              <b className="cut" dir="auto" lang={langOf(file.name)}>
                {file.name}
              </b>
              {on && <Yes />}
            </button>
          );
        })}
        {shown.length > most && (
          <button type="button" className="btn outline rest" onClick={() => setMost(Infinity)}>
            Show all {shown.length}
          </button>
        )}
        {!shown.length && (
          <p className="empty">{live.length ? 'No file fits that.' : 'You haven’t added any files yet. Start with one from this device.'}</p>
        )}
      </div>
      <footer>
        {device}
        {!phone && (
          <>
            <span className="grow" role="status">
              {chosen.length ? `${count(chosen.length, 'file')} picked` : 'Pick one or more'}
            </span>
            <button type="button" className="btn outline" onClick={onClose}>
              Cancel
            </button>
          </>
        )}
        {add}
      </footer>
    </>
  );
}
