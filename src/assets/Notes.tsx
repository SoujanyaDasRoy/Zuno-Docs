import { useState, type KeyboardEvent } from 'react';
import { kindOf, licences, type Asset } from '../library/files.ts';
import { changeFile, useLibrary } from '../library/library.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';

/** What people add to a file: they can always change it, and the file itself stays as it is. Every letter is saved at once. */
export function Notes({ file }: { file: Asset }) {
  const say = (change: Partial<Asset>) => changeFile(file.id, change);
  const seen = ['picture', 'video'].includes(kindOf(file));
  return (
    <>
      <label className="fld">
        <span>{seen ? 'Description, for people who can’t see it' : 'Description'}</span>
        <textarea dir="auto" value={file.about ?? ''} onChange={(e) => say({ about: e.target.value || undefined })} />
      </label>
      <Keywords file={file} />
      <label className="fld">
        <span>Copyright</span>
        <span className="input">
          <input dir="auto" autoComplete="off" value={file.rights ?? ''} onChange={(e) => say({ rights: e.target.value || undefined })} />
        </span>
      </label>
      <div className="fld">
        <span id="licence">Licence</span>
        <Menu
          label={`Licence: ${file.licence ? licences[file.licence] : 'nothing chosen'}`}
          className="btn outline picks-1"
          align="start"
          items={[
            ...Object.entries(licences).map(([licence, text]) => ({
              text,
              small: licence,
              on: file.licence === licence,
              pick: () => say({ licence }),
            })),
            ...(file.licence ? (['line', { text: 'Take it off', pick: () => say({ licence: undefined }) }] as const) : []),
          ]}
        >
          <span className={`grow cut ${file.licence ? '' : 'mut'}`}>{file.licence ? licences[file.licence] : 'What others may do with it'}</span>
          <Icon name="chevrons-up-down" />
        </Menu>
      </div>
    </>
  );
}

function Keywords({ file }: { file: Asset }) {
  const files = useLibrary((l) => l.files);
  const [adding, setAdding] = useState(false);
  const words = file.words ?? [];
  const has = (word: string) => words.some((w) => w.toLowerCase() === word.toLowerCase());
  const known = [...new Set([...files.values()].flatMap((f) => f.words ?? []))].filter((w) => !has(w));

  const add = (box: HTMLInputElement) => {
    const added = box.value.split(',').map((w) => w.trim()).filter((w) => w && !has(w));
    if (added.length) changeFile(file.id, { words: [...words, ...new Set(added)] });
    box.value = '';
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') e.currentTarget.value = '';
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.currentTarget.value.trim())) setAdding(false);
    else if (e.key === 'Enter' || e.key === ',') add(e.currentTarget);
    else return;
    e.preventDefault();
  };

  return (
    <div className="fld">
      <span>Keywords</span>
      <div className="kws">
        {words.map((word) => (
          <span key={word} className="kw">
            <span className="cut" dir="auto">
              {word}
            </span>
            <button
              type="button"
              aria-label={`Take off ${word}`}
              onClick={() => changeFile(file.id, { words: words.filter((w) => w !== word) })}
            >
              <Icon name="x" size={12} />
            </button>
          </span>
        ))}
        {adding ? (
          <span className="kw">
            <input
              autoFocus
              aria-label="New keyword"
              list="keywords"
              maxLength={60}
              dir="auto"
              enterKeyHint="done"
              onKeyDown={keys}
              onBlur={(e) => {
                add(e.currentTarget);
                setAdding(false);
              }}
            />
            <datalist id="keywords">
              {known.map((w) => (
                <option key={w} value={w} />
              ))}
            </datalist>
          </span>
        ) : (
          <button type="button" className="btn dash" aria-label="Add a keyword" onClick={() => setAdding(true)}>
            <Icon name="plus" size={14} />
            Add
          </button>
        )}
      </div>
    </div>
  );
}
