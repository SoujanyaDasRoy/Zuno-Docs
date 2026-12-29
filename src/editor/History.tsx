import { EditorContent, useEditor, type UseEditorOptions } from '@tiptap/react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { compare, whose, withTitle } from '../library/compare.ts';
import { nameOf, nameVersion, putVersionBack, useLibrary, versionsOf } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf } from '../library/places.ts';
import { count, langOf } from '../library/text.ts';
import type { Doc, Piece } from '../library/types.ts';
import { rowsOf, versionOf, type Row, type Version } from '../library/versions.ts';
import { day, time } from '../library/when.ts';
import { ask } from '../ui/Ask.tsx';
import { Avatar, FolderMark } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { Changes, firstWord } from './changes.ts';
import { jumpTo } from './contents.ts';
import { show } from './show.tsx';
import './history.css';

/** The old versions of a document. You read one, see what changed since, or put it back. */

type Props = { doc: Doc; phone: boolean; onCopy: (version: Version) => void; onBack: () => void };

const capital = (text: string) => text.replace(/^./, (c) => c.toUpperCase());
const dayOf = (v: Version) => capital(day(v.at));

export default function History({ doc, phone, onCopy, onBack }: Props) {
  const people = useLibrary((l) => l.people);
  const hue = useLibrary((l) => (doc.binned ? 'grey' : (folderOf(doc, l)?.hue ?? 'grey')));
  const [old, setOld] = useState<Version[] | null>(null);
  const [picked, pick] = useState('');
  const [since, setSince] = useState(false);
  const [n, setN] = useState(1);
  const desk = useRef<HTMLDivElement>(null);

  const load = () =>
    versionsOf(doc.id).then(setOld, (error) => {
      console.error(error);
      setOld([]);
      toast('Zuno couldn’t read the old versions. Load the page again to try once more.');
    });
  // Again when the document changes in another tab, because that can leave a new old version behind.
  useEffect(() => void load(), [doc.id, doc.edited]);

  const rows = useMemo(() => old && rowsOf(versionOf(doc), old, doc.created), [old, doc]);
  const now = rows?.[0].version;
  // You come here for what isn't there any more, so it starts with the newest old one.
  const version = picked === 'now' ? now : (rows?.find((r) => r.version.id === picked) ?? rows?.[1] ?? rows?.[0])?.version;
  const { body, changes } = useMemo(
    () => (since ? compare(withTitle(version!), withTitle(now!)) : { body: version ? withTitle(version) : { type: 'doc' }, changes: [] }),
    [version, now, since],
  );
  const change = changes[n - 1];

  useEffect(() => {
    const at = desk.current?.querySelector(`[data-n="${n}"]`);
    if (at) void jumpTo(at, 'center');
    else desk.current?.scrollTo(0, 0);
  }, [version, since, n]);

  if (!rows || !now || !version) return null;
  const who = (id: string) => people[id]?.name.split(' ')[0] ?? 'Someone';
  const choose = (id: string) => {
    pick(id);
    setN(1);
  };

  const putBack = async () => {
    try {
      const undo = await putVersionBack(version);
      choose('now');
      setSince(false);
      toast(`This version is back. The one from ${day(now.at)} is still in the list.`, 'Undo', undo);
    } catch (error) {
      console.error(error);
      toast('Zuno couldn’t keep the version from now, so nothing was changed. This browser may be out of room.');
    }
  };
  const rename = (v: Version) =>
    ask({
      title: v.name ? 'Change its name' : 'Give this version a name',
      text: `A version with a name always stays.${v.name ? ' Leave the box empty to take the name away.' : ''}`,
      label: `${dayOf(v)}, ${time(v.at)}, by ${who(v.by)}`,
      value: v.name,
      check: (name) => !name && !v.name && 'Give it a name first.',
      button: 'Save',
      done: (name) =>
        void nameVersion(v, name).then(load, (error) => {
          console.error(error);
          toast('Zuno couldn’t save the name. This browser may be out of room.');
        }),
    });

  const rowOf = ({ version: v, first, moved }: Row) => {
    const on = v === version;
    const kind = v === now ? 'As it is now' : first && 'The first version';
    return (
      <Fragment key={v.id}>
        <button type="button" className="ver" aria-pressed={on} onClick={() => choose(v === now ? 'now' : v.id)}>
          <Avatar {...people[v.by]} size={28} />
          <span className="grow">
            <b className="cut" dir="auto">
              {v.name ?? (kind || time(v.at))}
            </b>
            <small>{[v.name && kind, (v.name || kind) && time(v.at), who(v.by)].filter(Boolean).join(', ')}</small>
          </span>
          {moved && (moved.plus > 0 || moved.less > 0) && (
            <span className="moved" title={`${count(moved.plus, 'word')} added, ${count(moved.less, 'word')} taken out`}>
              {moved.plus > 0 && <span className="plus">+{moved.plus}</span>}
              {moved.less > 0 && <span className="less">−{moved.less}</span>}
            </span>
          )}
          {v.name && <Icon name="bookmark-check" />}
        </button>
        {on && (
          <button type="button" className="btn ghost sm name-v" onClick={() => rename(v)}>
            <Icon name="pencil" size={14} />
            {v.name ? 'Change its name' : 'Give it a name'}
          </button>
        )}
      </Fragment>
    );
  };
  const list = (
    <div className="days">
      {[...Map.groupBy(rows, (r) => dayOf(r.version))].map(([name, some], i) => (
        <section key={name}>
          <h3>
            {name}
            {!i && rows.some((r) => r.moved) && <span>Words</span>}
          </h3>
          {some.map(rowOf)}
        </section>
      ))}
      <p className="keeps">
        <Icon name="clock" />
        <span>
          {rows.length > 1
            ? 'Every version stays for two days, then one a day for a month, then one a week. A version with a name always stays.'
            : 'Zuno keeps the next version once nobody has typed for ten minutes.'}
        </span>
      </p>
    </div>
  );

  const ways = (
    <Segmented
      label="What to show"
      value={since ? 'since' : 'then'}
      onPick={(way) => {
        setSince(way === 'since');
        setN(1);
      }}
      options={[
        { value: 'then', text: 'That day' },
        { value: 'since', text: 'What changed since' },
      ]}
    />
  );
  const by = change && whose(change, { body: withTitle(version) }, rows.slice(0, rows.findIndex((r) => r.version === version)).reverse().map((r) => ({ ...r.version, body: withTitle(r.version) })));
  const step = (by: number) => setN(((n - 1 + by + changes.length) % changes.length) + 1);
  const walk = since && (
    <div className={phone ? 'dock walk-c' : 'walk-c'} role="group" aria-label="Changes">
      <span className="grow" role="status">
        <b>{change ? `Change ${n} of ${changes.length}` : version === now ? 'This is how it is now' : 'The words are still the same'}</b>
        {by && <small>{`${who(by.by)}, ${day(by.at)} ${time(by.at)}`}</small>}
      </span>
      {change && (
        <>
          <button type="button" className="btn ghost icon" aria-label="The change before" onClick={() => step(-1)}>
            <Icon name="arrow-up" size={phone ? 20 : 16} />
          </button>
          <button type="button" className="btn ghost icon" aria-label="The next change" onClick={() => step(1)}>
            <Icon name="arrow-down" size={phone ? 20 : 16} />
          </button>
        </>
      )}
    </div>
  );

  const when = version === now ? 'As it is now' : `${dayOf(version)}, ${time(version.at)}`;
  const page = (
    <div ref={desk} className="lay-d graph" tabIndex={0} role="region" aria-label={`${nameOf(version)}, ${when}`}>
      <div className="lifted">
        <span className="tab">
          <Icon name="history" />
          {when}
        </span>
        <Sheet body={body} />
      </div>
      <style>{`.lay-d [data-n="${n}"]{--now:2.5px}`}</style>
      {!phone && walk}
    </div>
  );
  const back = (
    <button type="button" className="btn primary" disabled={version === now} onClick={() => void putBack()}>
      Put this version back
    </button>
  );

  if (phone)
    return (
      <div className={`edit canvas ph c-${hue}`}>
        <div className="ph">
          <header className="ph-bar">
            <button type="button" className="btn icon" aria-label="Back" onClick={onBack}>
              <Icon name="chevron-left" size={24} />
            </button>
            <div className="t1">
              <b>Version history</b>
              <small className="cut" dir="auto">
                {nameOf(doc)}
              </small>
            </div>
            <Menu
              label="More for this version"
              className="btn icon"
              items={[
                { text: 'Make a copy', icon: 'copy', pick: () => onCopy(version) },
                ...(doc.binned || version === now ? [] : [{ text: 'Put this version back', icon: 'rotate-ccw' as const, pick: () => void putBack() }]),
              ]}
            >
              <Icon name="ellipsis" size={20} />
            </Menu>
          </header>
          <div className="ph-seg">{ways}</div>
        </div>
        {page}
        {walk || (
          <section className="pop tray old-p" aria-label="Versions">
            {list}
            {!doc.binned && back}
          </section>
        )}
      </div>
    );
  return (
    <div className={`edit canvas c-${hue}`}>
      <header className="bar">
        <div>
          <button type="button" className="btn ghost icon" aria-label="Back to the document" title="Back to the document" onClick={onBack}>
            <Icon name="arrow-left" />
          </button>
          <nav className="crumb" aria-label="Location">
            <a href={to.doc(doc.id)}>
              <FolderMark hue={hue} solid />
              <span className="cut" dir="auto" lang={langOf(nameOf(doc))}>
                {nameOf(doc)}
              </span>
            </a>
            <Icon name="chevron-right" size={14} />
            <b>Version history</b>
          </nav>
        </div>
        {ways}
        <div>
          <button type="button" className="btn ghost" aria-label="Make a copy" title="Make a copy of this version" onClick={() => onCopy(version)}>
            <Icon name="copy" />
            <span className="copy-v">Make a copy</span>
          </button>
          {!doc.binned && back}
        </div>
      </header>
      <main tabIndex={-1} className="desk-2">
        {page}
        <aside className="side-r" aria-label="Versions">
          {list}
        </aside>
      </main>
    </div>
  );
}

/** One version, or two in one. Its first line is the title (`withTitle`). */
export function Sheet({ body }: { body: Piece }) {
  const isTitle = (line: Piece) => line.attrs?.level === 1;
  const text = useMemo(() => ({ ...body, content: body.content?.filter((line) => !isTitle(line)) }), [body]);
  const title = body.content?.filter(isTitle).flatMap((line) => line.content ?? []) ?? [];
  const words = title.map((piece) => piece.text).join('');
  const [options] = useState<UseEditorOptions>(() => ({
    extensions: [...show, Changes],
    content: text,
    editable: false,
    textDirection: 'auto',
    immediatelyRender: false,
    editorProps: { attributes: { class: 'type' } },
  }));
  const editor = useEditor(options);
  useEffect(() => void editor?.commands.setContent(text, { emitUpdate: false }), [editor, text]);
  return (
    <article className="sheet-o">
      <h1 className="title" lang={langOf(words)} dir="auto">
        <span>
          {title.map((piece, i) => {
            const note = piece.marks?.find((m) => m.type === 'change')?.attrs;
            if (!note) return piece.text;
            const Tag = note.way === 'in' ? 'ins' : 'del';
            const first = firstWord(piece.text!);
            return (
              <Tag key={i} data-n={note.n as number}>
                <span className="sign-1">{first}</span>
                {piece.text!.slice(first.length)}
              </Tag>
            );
          })}
          {!words && 'Untitled'}
        </span>
      </h1>
      <div className="words">
        <EditorContent editor={editor} />
      </div>
    </article>
  );
}
