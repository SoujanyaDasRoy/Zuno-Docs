import { useId, useState, type ReactNode } from 'react';
import { begin, changeSpace, changeYou, useLibrary } from '../library/library.ts';
import { Sign } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Leaf } from './Catch.tsx';

/** What someone sees the very first time: who they are, what this place is called, and what is in it. */
export function Welcome() {
  const account = useLibrary((l) => l.account);
  // Your account knows your name already, and Zuno may hear it from the server a moment later.
  const [name, setName] = useState<string>();
  const [space, setSpace] = useState('My workspace');
  const [examples, setExamples] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const open = async () => {
    setBusy(true);
    // Left as your account has it, it keeps following your account.
    if (name?.trim() && name.trim() !== account?.name) changeYou({ name: name.trim() });
    changeSpace({ name: space.trim() || 'My workspace', hue: 'lime' });
    try {
      await begin(examples);
    } catch (error) {
      console.error(error);
      setFailed(true);
      setBusy(false);
    }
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
        <fieldset>
          <legend>How do you want to start?</legend>
          <div className="goes-2">
            <Start title="With nothing in it" text="Your first page is waiting." hue="lime" on={!examples} onPick={() => setExamples(false)}>
              <Leaf at={[-64, 46, -3]} hue="green" icon="square-pen" say="Yours" title="" />
            </Start>
            <Start title="With examples" text="The papers of a made-up library, to try things on. You can clear them away in Settings." hue="blue" on={examples} onPick={() => setExamples(true)}>
              <Leaf at={[-150, 70, -9]} hue="violet" icon="file-text" say="Plan" title="Night reading room" />
              <Leaf at={[22, 70, 9]} hue="orange" icon="file-text" say="Letter" title="To the council" />
              <Leaf at={[-64, 44, -1]} hue="pink" icon="file-text" say="Minutes" title="Board meeting" />
            </Start>
          </div>
        </fieldset>
        <p className="heed">
          <Icon name="triangle-alert" size={18} />
          <span>
            <b>Your documents stay in this browser, on this device.</b> Zuno has no copy. Clearing this browser’s data deletes them, so
            download them now and then.
          </span>
        </p>
        {failed && (
          <p className="say" role="alert">
            <Icon name="circle-alert" />
            Zuno couldn’t save the examples here. Try again, or start with nothing in it.
          </p>
        )}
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

type StartProps = { title: string; text: string; hue: string; on: boolean; onPick: () => void; children: ReactNode };
const Start = ({ title, text, hue, on, onPick, children }: StartProps) => (
  <label className="goes">
    <input type="radio" className="said-only" name="start" checked={on} onChange={onPick} />
    <span className={`graph c-${hue}`} aria-hidden="true">
      {children}
    </span>
    <b>
      {title}
      {on && <Icon name="circle-check" size={18} />}
    </b>
    <p>{text}</p>
  </label>
);
