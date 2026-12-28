import { useId, useState } from 'react';
import { Icon } from '../ui/Icon.tsx';

type Props = { label: string; about: string; value: string; onSave: (name: string) => void };

/** A name that is saved as you type. Never an empty one: then the last name stays, and the field says so. */
export function NameField({ label, about, value, onSave }: Props) {
  const id = useId();
  const [typed, setTyped] = useState<string>();
  const text = typed ?? value;
  const empty = !text.trim();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`input ${empty ? 'wrong' : ''}`}>
        <input
          id={id}
          value={text}
          maxLength={60}
          autoComplete="off"
          dir="auto"
          aria-invalid={empty}
          aria-describedby={`${id}-say`}
          onChange={(e) => {
            setTyped(e.target.value);
            if (e.target.value.trim()) onSave(e.target.value.trim());
          }}
          onBlur={() => setTyped(undefined)}
        />
      </div>
      <div id={`${id}-say`} aria-live="polite">
        {empty ? (
          <p className="say">
            <Icon name="circle-alert" />
            Write a name here. “{value}” stays until you do.
          </p>
        ) : (
          <small>{about}</small>
        )}
      </div>
    </div>
  );
}
