import { AnimatePresence } from 'motion/react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { choicesFor, factNamed, factsIn, hueOf, sayFact } from '../library/facts.ts';
import { forgetChoice, useLibrary } from '../library/library.ts';
import type { Fact } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import { factIcon, factIcons, Pill, Yes } from '../ui/bits.tsx';
import { usePhone } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { first, Modal } from '../ui/Modal.tsx';
import { Popup } from '../ui/Popup.tsx';
import { toast } from '../ui/Toast.tsx';

/** Changes the facts, starting from how they are at that moment. */
type Change = (to: (facts: Fact[]) => Fact[]) => void;

const kinds: [Fact['kind'], string][] = [
  ['words', 'Words'],
  ['day', 'A day'],
  ['number', 'A number'],
  ['choice', 'One of a few'],
  ['yes', 'Yes or no'],
];

/** Everything that can have facts of your own. */
const useThings = () => {
  const docs = useLibrary((l) => l.docs);
  const files = useLibrary((l) => l.files);
  return [...docs.values(), ...files.values()];
};

/** Facts of your own about a document or a file, such as "Due date". */
export function Facts({ facts = [], change }: { facts?: Fact[]; change: Change }) {
  const list = useRef<HTMLDListElement>(null);
  const add = (fact: Fact) => {
    flushSync(() => change((now) => [...now, fact]));
    list.current!.querySelector<HTMLElement>('div:last-child > dd :is(textarea, input, button)')?.focus();
  };
  return (
    <>
      <dl className="own" ref={list}>
        {facts.map((fact) => (
          <div key={fact.name}>
            <dt>
              <Name fact={fact} facts={facts} change={change} />
            </dt>
            <dd>
              <Value fact={fact} change={change} />
            </dd>
          </div>
        ))}
      </dl>
      <AddFact facts={facts} onAdd={add} />
    </>
  );
}

const rewrite = (name: string, part: Partial<Fact>) => (facts: Fact[]) => facts.map((f) => (f.name === name ? { ...f, ...part } : f));
const taken = (name: string, facts: Fact[]) => factNamed(name, { facts }) && `“${name}” is here already.`;

function Name({ fact, facts, change }: { fact: Fact; facts: Fact[]; change: Change }) {
  const { name } = fact;
  const rename = () =>
    ask({
      title: 'Rename this fact',
      text: 'It keeps its old name in other places.',
      label: 'Name of the fact',
      value: name,
      check: (next) => (!next ? 'Give the fact a name first.' : taken(next, facts.filter((f) => f !== fact))),
      button: 'Rename',
      done: (next) => change(rewrite(name, { name: next })),
    });
  const remove = () => {
    const at = facts.indexOf(fact);
    change((now) => now.filter((f) => f.name !== name));
    toast(`“${name}” is taken off`, 'Undo', () => change((now) => (factNamed(name, { facts: now }) ? now : [...now.slice(0, at), fact, ...now.slice(at)])));
  };
  return (
    <Menu
      label={`${name}: rename it or take it off`}
      className="own-n"
      align="start"
      items={[
        { text: 'Rename', icon: 'pencil', pick: rename },
        { text: 'Take it off', icon: 'x', pick: remove },
      ]}
    >
      <Icon name={factIcon(fact)} />
      <span className="cut" dir="auto">
        {name}
      </span>
    </Menu>
  );
}

const nothing = <span className="mut">Empty</span>;

/** What a fact says, to change right where it stands. Every letter is saved at once. */
function Value({ fact, change }: { fact: Fact; change: Change }) {
  const { name, kind, value } = fact;
  const things = useThings();
  const said = sayFact(fact);
  const write = (part: Partial<Fact>) => change(rewrite(name, part));

  if (kind === 'words' || kind === 'number')
    return (
      <textarea
        rows={1}
        aria-label={name}
        placeholder="Empty"
        dir="auto"
        inputMode={kind === 'number' ? 'decimal' : undefined}
        enterKeyHint="done"
        value={value}
        onChange={(e) => write({ value: e.target.value.replace(/\n/g, ' ') })}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
      />
    );
  // The browser's own field for days shows while you use it. The rest of the time the day is written out.
  if (kind === 'day')
    return (
      <span className="a-day">
        <input type="date" aria-label={name} max="9999-12-31" value={value} onChange={(e) => write({ value: e.target.value })} />
        <span aria-hidden="true">{said || nothing}</span>
      </span>
    );

  const choices: [string, boolean][] = kind === 'yes' ? [['yes', true], ['no', true]] : choicesFor(name, things);
  const pick = (choice: string) =>
    write(kind === 'yes' ? { value: choice } : { value: choice, choices: [...new Set([...choices.map(([c]) => c), choice])].filter(Boolean) });
  const items: MenuItem[] = [
    ...choices.map(([choice, used]): MenuItem => ({
      text: sayFact({ ...fact, value: choice }),
      front: kind === 'choice' && <i className={`dot c-${hueOf(choice)}`} />,
      on: choice === value,
      pick: () => pick(choice),
      away: used ? undefined : { label: `Forget “${choice}”`, run: () => forgetChoice(name, choice) },
    })),
    ...(kind === 'choice'
      ? [
          {
            text: 'Add a choice',
            icon: 'plus' as const,
            pick: () =>
              ask({
                title: `A choice for “${name}”`,
                label: 'Choice',
                check: (choice) => !choice && 'Write the choice first.',
                button: 'Add',
                done: (choice) => pick(choices.find(([c]) => c.toLowerCase() === choice.toLowerCase())?.[0] ?? choice),
              }),
          },
        ]
      : []),
    ...(value ? ['line' as const, { text: 'Leave it empty', icon: 'x' as const, pick: () => pick('') }] : []),
  ];
  return (
    <Menu label={`${name}: ${said || 'empty'}`} className="own-v" align="start" items={items}>
      {!value ? nothing : kind === 'choice' ? <Pill hue={hueOf(value)}>{value}</Pill> : said}
    </Menu>
  );
}

function AddFact({ facts, onAdd }: { facts: Fact[]; onAdd: (fact: Fact) => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const phone = usePhone();
  const close = () => {
    button.current?.focus();
    setOpen(false);
  };
  const form = (
    <NewFact
      facts={facts}
      onClose={close}
      onAdd={(fact) => {
        flushSync(close);
        onAdd(fact);
      }}
    />
  );
  return (
    <>
      <button
        ref={button}
        type="button"
        className="btn ghost sm add-f"
        aria-haspopup="dialog"
        aria-expanded={open}
        // Without this, pressing the button again would first close the box and then open it once more.
        onPointerDown={(e) => open && e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <Icon name="plus" size={14} />
        Add a fact of your own
      </button>
      {phone ? (
        <Modal open={open} onClose={close} label="A fact of your own" className="dlg" sheet>
          {form}
        </Modal>
      ) : (
        <AnimatePresence>
          {open && (
            <Popup
              className="dlg newfact"
              role="dialog"
              aria-label="A fact of your own"
              at={() => button.current?.getBoundingClientRect()}
              // Going to another window leaves the box open.
              onBlur={(e) => e.target !== document.activeElement && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') return;
                e.stopPropagation();
                close();
              }}
            >
              {form}
            </Popup>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

function NewFact({ facts, onClose, onAdd }: { facts: Fact[]; onClose: () => void; onAdd: (fact: Fact) => void }) {
  const id = useId();
  const known = factsIn(useThings());
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Fact['kind']>('words');
  const [wrong, setWrong] = useState<string>();
  // A name means the same everywhere, or nobody could search for it.
  const same = factNamed(name, { facts: known });
  const kind = same?.kind ?? picked;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const called = same?.name ?? name.trim();
    const problem = !called ? 'Give the fact a name first.' : taken(called, facts);
    setWrong(problem);
    if (problem) return e.currentTarget.querySelector('input')!.focus();
    onAdd({ name: called, kind, value: '' });
  };

  return (
    <form onSubmit={submit}>
      <h2>A fact of your own</h2>
      <label className="fld">
        <span>Name</span>
        <span className={`input ${wrong ? 'wrong' : ''}`}>
          <input
            ref={first}
            list={`${id}l`}
            value={name}
            placeholder="Such as “Due date”"
            maxLength={60}
            autoComplete="off"
            dir="auto"
            aria-invalid={!!wrong}
            aria-describedby={`${id}w`}
            onChange={(e) => {
              setName(e.target.value);
              setWrong(undefined);
            }}
          />
        </span>
      </label>
      <datalist id={`${id}l`}>
        {known
          .filter((f) => !factNamed(f.name, { facts }))
          .map((f) => (
            <option key={f.name} value={f.name} />
          ))}
      </datalist>
      <div id={`${id}w`} role="alert">
        {wrong && (
          <p className="say">
            <Icon name="circle-alert" />
            {wrong}
          </p>
        )}
      </div>
      <div className="sorts-5" role="radiogroup" aria-label="Kind of fact">
        {kinds.map(([sort, text]) => (
          <label key={sort}>
            <input type="radio" name={id} className="said-only" checked={sort === kind} disabled={!!same} onChange={() => setPicked(sort)} />
            <Icon name={factIcons[sort]} size={18} />
            {text}
            <Yes />
          </label>
        ))}
      </div>
      {same && !wrong && <p className="mut dlg-t">You use “{same.name}” in other places too, so it is the same kind here.</p>}
      <div className="row dlg-b">
        <button type="button" className="btn outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          Add
        </button>
      </div>
    </form>
  );
}
