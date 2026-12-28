import { useEffect, useState } from 'react';
import { ask } from '../ui/Ask.tsx';
import { Icon } from '../ui/Icon.tsx';
import { capsOf, groups, keysOf, nameOfPress, ownerOf, refused, resetKeys, setKeys, useKeys } from '../ui/keys.ts';
import { toast } from '../ui/Toast.tsx';

const all = Object.values(groups).flat();
/** Two columns, in the order you would read them. */
const columns = [
  ['Anywhere', 'Words'],
  ['Blocks', 'Changes'],
] as const;

export function Keyboard() {
  const yours = useKeys();
  /** The line that is waiting for new keys. */
  const [waiting, setWaiting] = useState<string>();

  useEffect(() => {
    if (!waiting) return;
    // A question about these keys may be open on top. It answers for itself.
    const busy = () => !!document.querySelector('dialog[open]');
    const give = (keys: string) => {
      setKeys(waiting, keys);
      setWaiting(undefined);
    };
    const press = (e: KeyboardEvent) => {
      if (busy()) return;
      if (e.key === 'Tab') return setWaiting(undefined);
      // First in line, so these keys don't also do what they do today.
      e.preventDefault();
      e.stopPropagation();
      const keys = nameOfPress(e);
      if (!keys) {
        if (e.key === 'Escape') setWaiting(undefined);
        else if (e.key === 'Backspace' || e.key === 'Delete') give('');
        else if (e.key.length === 1) toast('Hold Ctrl or Alt as well. One key alone is for typing.');
        return;
      }
      const no = refused(keys);
      if (no) return toast(no);
      const owner = ownerOf(keys);
      if (!owner || owner.id === waiting) return give(keys);
      ask({
        title: `${capsOf(keys).join(' ')} already ${owner.does}`,
        text: `Use it for ${all.find((s) => s.id === waiting)!.name} instead? ${owner.name} will have no keys until you give it new ones.`,
        cancel: 'Choose other keys',
        button: 'Use them here',
        done: () => give(keys),
      });
    };
    const away = (e: PointerEvent) => !busy() && !(e.target as Element).closest('.rec') && setWaiting(undefined);
    addEventListener('keydown', press, true);
    addEventListener('pointerdown', away, true);
    return () => {
      removeEventListener('keydown', press, true);
      removeEventListener('pointerdown', away, true);
    };
  }, [waiting]);

  return (
    <div className="set whole">
      <div className="row between keys-h">
        <p className="mut big" aria-live="polite">
          {waiting ? 'Backspace takes the keys away. Escape leaves them as they were.' : 'Choose a line, then press the keys you want.'}
        </p>
        <button type="button" className="btn outline" disabled={!Object.keys(yours).length} onClick={resetKeys}>
          <Icon name="rotate-ccw" />
          Put them all back
        </button>
      </div>
      <div className="short">
        {columns.map((names) => (
          <div key={names[0]}>
            {names.map((name) => (
              <section key={name}>
                <h2>{name}</h2>
                {groups[name].map((s) => {
                  const caps = capsOf(keysOf(s.id));
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`sc ${waiting === s.id ? 'rec' : ''}`}
                      aria-label={
                        waiting === s.id ? `${s.name}: press the new keys` : `${s.name}: ${caps.join(' ') || 'no keys yet'}. Change`
                      }
                      onClick={() => setWaiting(s.id)}
                    >
                      <span>{s.name}</span>
                      <span>
                        {waiting === s.id ? (
                          <span className="press">Press the new keys</span>
                        ) : caps.length ? (
                          caps.map((cap) => (
                            <span key={cap} className="key">
                              {cap}
                            </span>
                          ))
                        ) : (
                          <span className="btn dash">
                            <Icon name="plus" size={14} />
                            Add keys
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
