import { useId, useState } from 'react';
import { begin, changeSpace, changeYou, useLibrary } from '../library/library.ts';
import { Sign } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';

/** What someone sees the very first time: who they are, and what this place is called. */
export function Welcome() {
  const account = useLibrary((l) => l.account);
  // Your account knows your name already, and Zuno may hear it from the server a moment later.
  const [name, setName] = useState<string>();
  const [space, setSpace] = useState('My workspace');
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    // Left as your account has it, it keeps following your account.
    if (name?.trim() && name.trim() !== account?.name) changeYou({ name: name.trim() });
    changeSpace({ name: space.trim() || 'My workspace', hue: 'lime' });
    await begin();
  };

  return (
    <main className="hello">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void open();
        }}
      >
        <header>
          <Sign hue="lime" />
          <h1 className="h">Welcome to Zuno</h1>
        </header>
        <div className="hello-2">
          <Name label="Your name" about="It goes on your comments and on what you change." value={name ?? account?.name ?? ''} onChange={setName} auto="name" />
          <Name label="Your workspace’s name" about="The place where all your documents are." value={space} onChange={setSpace} auto="off" />
        </div>
        <p className="heed">
          <Icon name="triangle-alert" size={18} />
          <span>
            <b>Your documents stay in this browser, on this device.</b> Zuno has no copy. Clearing this browser’s data deletes them, so
            download them now and then.
          </span>
        </p>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Opening…' : 'Open Zuno'}
        </button>
      </form>
    </main>
  );
}

type NameProps = { label: string; about: string; value: string; onChange: (value: string) => void; auto: string };
function Name({ label, about, value, onChange, auto }: NameProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="input">
        <input id={id} value={value} maxLength={60} autoComplete={auto} dir="auto" aria-describedby={`${id}-say`} onChange={(e) => onChange(e.target.value)} />
      </div>
      <small id={`${id}-say`}>{about}</small>
    </div>
  );
}
