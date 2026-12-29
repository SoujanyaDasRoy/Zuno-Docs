import { getSchema } from '@tiptap/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { bothTalks, compare, first, only, settled, withTitle, type Choice } from '../library/compare.ts';
import { keepBoth, nameOf, oneAgain, settle, useLibrary } from '../library/library.ts';
import { count, langOf } from '../library/text.ts';
import type { Doc, Piece } from '../library/types.ts';
import { ago } from '../library/when.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { jumpTo } from './contents.ts';
import { Sheet } from './History.tsx';
import { schema } from './schema.ts';

/** Two versions of one document next to each other. You keep one, keep both, or take the best pieces of each. */

type Side = 'out' | 'in';
type Props = { second: Doc; phone: boolean; onDone: (id: string) => void; onBack: () => void };

const isTitle = (line: Piece) => line.type === 'heading' && line.attrs?.level === 1;
const names = { out: 'First version', in: 'Second version' };
/** Its own title, without what `join` in library.ts put behind it. */
const titled = (doc: Doc) => ({ ...doc, title: doc.title.replace(/ \(second version\)$/, '') });

export default function Compare({ second, phone, onDone, onBack }: Props) {
  const a = useLibrary((l) => l.docs.get(second.twin!))!;
  const b = useMemo(() => titled(second), [second]);
  const { body, changes } = useMemo(() => compare(withTitle(a), withTitle(b)), [a.title, a.body, b.title, b.body]);
  const [picks, setPicks] = useState<Record<number, Choice>>({});
  const [n, setN] = useState(1);
  /** The one a phone shows. It has no room for two. */
  const [side, setSide] = useState<Side>('out');
  const desk = useRef<HTMLElement>(null);
  const change = changes[n - 1];
  const newer: Side = a.edited > b.edited ? 'out' : 'in';
  const choice = (n: number): Choice => picks[n] ?? first(changes[n - 1], newer);

  // Someone wrote in one of them in the meantime, so the changes have other numbers now.
  useEffect(() => {
    setPicks({});
    setN(1);
  }, [body]);
  // On a phone, to the version that has something to show for this change.
  useEffect(() => {
    if (change && !change.removed.length) setSide('in');
    else if (change && !change.added.length) setSide('out');
  }, [change]);
  useEffect(() => {
    for (const at of desk.current?.querySelectorAll('.lay-d') ?? []) {
      const piece = at.querySelector(`[data-n="${n}"]`);
      if (piece) void jumpTo(piece, 'center');
    }
  }, [n, side, body]);

  // Old versions don't keep comments, so none is left behind.
  const comments = bothTalks(a.comments, b.comments);
  const done = async (work: () => ReturnType<typeof oneAgain>, said: string) => {
    settle(a.id);
    settle(second.id);
    try {
      const undo = await work();
      onDone(a.id);
      toast(said, 'Undo', undo);
    } catch (error) {
      console.error(error);
      toast('Zuno couldn’t do that, so both versions are still here. This browser may be out of room.');
    }
  };
  const keep = (way: Side) =>
    void done(() => oneAgain(second.id, way === 'in' ? { ...b, comments } : undefined), `Kept the ${names[way].toLowerCase()}. The other one is in the ${way === 'in' ? 'version history' : 'Recycle Bin'}.`);
  const both = () => {
    keepBoth(second.id);
    onDone(second.id);
    toast('Both stay, as two documents.');
  };
  const join = () => {
    const all = settled(body, choice).content ?? [];
    const title = all.filter(isTitle).flatMap((line) => line.content?.map((piece) => piece.text).join('') || []).join(' ');
    const lines = all.filter((line) => !isTitle(line));
    const text = { ...body, content: lines.length ? lines : [{ type: 'paragraph' }] };
    try {
      getSchema(schema).nodeFromJSON(text).check();
    } catch (error) {
      console.error(error);
      return toast('Some of these pieces don’t fit together. Choose the same version for changes that are close to each other.');
    }
    void done(
      () => oneAgain(second.id, { ...a, title, body: text, comments }),
      'Your two versions are one document again. Both old ones are kept.',
    );
  };

  const step = (by: number) => setN(((n - 1 + by + changes.length) % changes.length) + 1);
  const ticks = change?.say === 'Ticked' || change?.say === 'Unticked';
  const options: { value: Choice; text: string }[] = !change
    ? []
    : ticks || (change.added.length && change.removed.length)
      ? [{ value: 'out', text: 'First' }, { value: 'in', text: 'Second' }, ...(ticks ? [] : [{ value: 'both' as const, text: 'Both' }])]
      : [{ value: 'both', text: 'Keep it' }, { value: change.added.length ? 'out' : 'in', text: 'Leave it out' }];

  const sheet = (way: Side) => {
    const doc = way === 'out' ? a : b;
    return (
      <section key={way} className={`lay-d graph ${way === 'out' ? 'c-blue' : 'c-orange'}`} tabIndex={0} aria-label={names[way]}>
        <div className="lifted">
          <span className="tab">
            {names[way]}
            <small>changed {ago(doc.edited)}</small>
          </span>
          <One body={body} way={way} />
        </div>
      </section>
    );
  };
  const off = changes.filter(({ n }) => choice(n) !== 'both').map(({ n }) => `.${choice(n) === 'in' ? 'c-blue' : 'c-orange'} [data-n="${n}"]`);

  const walk = (
    <div className={phone ? 'dock walk-c' : 'walk-c'} role="group" aria-label="Changes">
      {change ? (
        <>
          <span role="status">
            <b>
              Change {n} of {changes.length}
            </b>
          </span>
          <Segmented label={`Change ${n}`} value={choice(n)} onPick={(way) => setPicks({ ...picks, [n]: way })} options={options} />
          <button type="button" className="btn ghost icon" aria-label="The change before" onClick={() => step(-1)}>
            <Icon name="arrow-up" size={phone ? 20 : 16} />
          </button>
          <button type="button" className="btn ghost icon" aria-label="The next change" onClick={() => step(1)}>
            <Icon name="arrow-down" size={phone ? 20 : 16} />
          </button>
        </>
      ) : (
        <span role="status">
          <b>Both say the same</b>
        </span>
      )}
    </div>
  );
  const page = (
    <main
      ref={desk}
      tabIndex={-1}
      className="versus"
      onClick={(e) => {
        const at = Number((e.target as Element).closest<HTMLElement>('[data-n]')?.dataset.n);
        if (at) setN(at);
      }}
    >
      {phone ? sheet(side) : [sheet('out'), sheet('in')]}
      <style>
        {`.versus [data-n="${n}"]{--now:2.5px}`}
        {off.length > 0 && `${off.join()}{--mine:transparent;--line:line-through;--ink:var(--muted-foreground);--sign:'\\2212';--says:'\\2212\\2002Left out'}`}
      </style>
      {walk}
    </main>
  );
  const whole = [
    { text: 'Keep only the first', icon: 'file-text' as const, pick: () => keep('out') },
    { text: 'Keep only the second', icon: 'file-text' as const, pick: () => keep('in') },
    { text: 'Keep both as two documents', icon: 'copy' as const, pick: both },
  ];
  const joinButton = (
    <button type="button" className={`btn primary ${phone ? 'word' : ''}`} title={`With what you chose for ${count(changes.length, 'change')}`} onClick={join}>
      Make it one
    </button>
  );

  return (
    <div className={`edit canvas ${phone ? 'ph' : ''}`}>
      {phone ? (
        <div className="ph">
          <header className="ph-bar">
            <button type="button" className="btn icon" aria-label="Back" onClick={onBack}>
              <Icon name="chevron-left" size={24} />
            </button>
            <div className="t1">
              <b>Two versions</b>
              <small className="cut" dir="auto">
                {nameOf(a)}
              </small>
            </div>
            {joinButton}
            <Menu label="More ways to choose" className="btn icon" items={whole}>
              <Icon name="ellipsis" size={20} />
            </Menu>
          </header>
          <div className="ph-seg">
            <Segmented
              label="Version"
              value={side}
              onPick={setSide}
              options={[
                { value: 'out', text: names.out },
                { value: 'in', text: names.in },
              ]}
            />
          </div>
        </div>
      ) : (
        <header className="bar two">
          <div>
            <button type="button" className="btn ghost icon" aria-label="Back to the document" title="Back to the document" onClick={onBack}>
              <Icon name="arrow-left" />
            </button>
            <nav className="crumb" aria-label="Location">
              <span className="cut" dir="auto" lang={langOf(nameOf(a))}>
                {nameOf(a)}
              </span>
              <Icon name="chevron-right" size={14} />
              <b>Two versions</b>
            </nav>
          </div>
          <div>
            {whole.map(({ text, pick }) => (
              <button key={text} type="button" className="btn ghost" onClick={pick}>
                {text}
              </button>
            ))}
            {joinButton}
          </div>
        </header>
      )}
      {page}
    </div>
  );
}

function One({ body, way }: { body: Piece; way: Side }) {
  return <Sheet body={useMemo(() => only(body, way), [body, way])} />;
}
