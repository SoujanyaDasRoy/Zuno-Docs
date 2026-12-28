import { Extension, type Editor } from '@tiptap/core';
import { undoDepth, closeHistory } from '@tiptap/pm/history';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { EditorContent, useEditor } from '@tiptap/react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createDoc, nameOf } from '../library/library.ts';
import { to } from '../library/links.ts';
import { langOf } from '../library/text.ts';
import type { Doc, Piece } from '../library/types.ts';
import { ask } from '../ui/Ask.tsx';
import { useLift, useMedia, useStored } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { pressCode } from './Code.tsx';
import { download } from './Dialogs.tsx';
import { SIGNS } from './markdown.ts';
import { changes, extras, reader, swap, type Line } from './rewrite.ts';
import { show } from './show.tsx';

type Props = {
  doc: Doc;
  editor: Editor;
  phone: boolean;
  /** What closing the window does. While something in it would get lost, that is asking first. */
  leave: RefObject<() => void>;
  onClose: () => void;
  onTitle: (title: string) => void;
};
type Result = ReturnType<ReturnType<typeof reader>['read']>;

/** The document as Markdown: the text to write in, and beside it what it becomes. */
export default function Markdown({ doc, editor, phone, leave, onClose, onTitle }: Props) {
  const [start] = useState(() => {
    const base: Doc = { ...doc, body: editor.getJSON() as Piece };
    return { base, ...reader(base), marks: extras(base) };
  });
  /** What someone wrote here is kept until they use it or throw it away, also when the page closes in between. */
  const [kept, keep] = useStored<{ id: string; was: string; text: string } | null>('markdown', null);
  const [old] = useState(kept?.id === doc.id && kept.text !== start.text ? kept : null);
  const [text, setText] = useState(old?.was === start.text ? old.text : start.text);
  const [result, setResult] = useState<Result>(() => start.read(start.text));
  /** Set when Zuno can't read what someone wrote. The result then stays what it was. */
  const [stuck, setStuck] = useState(false);
  const [tab, setTab] = useState<'write' | 'see'>('write');
  const [copied, setCopied] = useState(false);
  const small = useMedia('(max-width: 1000px)');
  const lift = useLift();
  const changed = text !== start.text;
  const lines = useMemo(() => changes(start.text, text), [start, text]);

  const look = () => {
    try {
      setResult(start.read(text));
      setStuck(false);
    } catch (error) {
      console.error(error);
      setStuck(true);
    }
  };
  const slow = useRef(0);
  useEffect(() => {
    // A long document takes a moment to read, so wait until someone pauses.
    const timer = setTimeout(() => {
      const from = performance.now();
      look();
      slow.current = performance.now() - from;
      if (changed) keep({ id: doc.id, was: start.text, text });
      else if (kept?.was === start.text) keep(null);
    }, 120 + 3 * slow.current);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => {
    if (changed) toast('What you wrote here last time is back.', 'Start over', () => setText(start.text));
    else if (old) toast('You wrote something here last time, but the document has changed since.', 'Show it', () => setText(old.text));
  }, []);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const close = () => {
    keep(null);
    onClose();
  };
  leave.current = () => {
    if (!changed) return close();
    ask({ title: 'Throw away what you changed?', text: 'The document stays as it was before you opened this.', button: 'Throw it away', cancel: 'Keep writing', red: true, done: close });
  };

  const written = (): Doc => {
    const { title, body } = start.read(text);
    return { ...start.base, title, body };
  };
  const use = () => {
    const next = written();
    const { title, body } = next;
    close();
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(start.base.body)) {
      const copy = createDoc({ ...next, title: `${nameOf(next)} (second version)` });
      return toast('This document changed in another tab. What you wrote is beside it, as a second version.', 'Open', () => (location.hash = to.doc(copy.id)));
    }
    const depth = undoDepth(editor.state);
    editor.view.dispatch(closeHistory(swap(editor.state, editor.schema.nodeFromJSON(body))));
    if (title !== start.base.title) onTitle(title);
    toast('Your changes are in the document.', 'Undo', () => {
      while (undoDepth(editor.state) > depth && editor.commands.undo());
      if (title !== start.base.title) onTitle(start.base.title);
    });
  };
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        if (text.includes('](picture:')) toast('Copied without its pictures. Download takes them along.');
      },
      () => toast('Your browser didn’t allow copying. Select the text and copy it yourself.'),
    );

  const locked = !editor.isEditable;
  const tabs = small && (
    <Segmented
      label="What to show"
      value={tab}
      onPick={setTab}
      options={[
        { value: 'write', text: locked ? 'Markdown' : 'Write' },
        { value: 'see', text: 'Result' },
      ]}
    />
  );
  const useIt = !locked && (
    <button type="button" className={phone ? 'btn word' : 'btn primary'} disabled={!changed || stuck} onClick={use}>
      Use it
    </button>
  );
  const cancel = locked ? 'Close' : 'Cancel';

  return (
    <>
      {phone ? (
        <>
          <header className="ph-bar">
            <button type="button" className="btn word" onClick={() => leave.current()}>
              {cancel}
            </button>
            <h2 className="t1">As Markdown</h2>
            {useIt}
          </header>
          <div className="ph-seg">{tabs}</div>
        </>
      ) : (
        <header className="row">
          <div className="grow">
            <h2>As Markdown</h2>
            <p className="mut">
              Markdown is a way to write headings, lists and tables with plain signs.
              {!locked && (small ? ' Write it here, then see what it becomes.' : ' Write on the left, see it on the right.')}
            </p>
          </div>
          {tabs}
        </header>
      )}
      <div className="md-2" style={{ paddingBottom: lift }}>
        <section className="md-l" hidden={small && tab !== 'write'}>
          <Write text={text} lines={lines} marks={start.marks} onChange={locked ? undefined : setText} focus={!phone} />
          <Note lines={lines} marks={start.marks} stuck={stuck} locked={locked} />
        </section>
        <See result={result} hidden={small && tab !== 'see'} fresh={!start.base.body.content?.some((c) => c.content)} />
      </div>
      {!phone && (
        <div className="row dlg-b">
          <button type="button" className="btn outline" onClick={() => void download(stuck ? start.base : written())}>
            <Icon name="download" />
            Download
          </button>
          <button type="button" className="btn outline" onClick={() => void copy()}>
            <Icon name={copied ? 'check' : 'copy'} />
            {copied ? 'Copied' : 'Copy'}
          </button>
          <span className="grow" />
          <button type="button" className="btn outline" onClick={() => leave.current()}>
            {cancel}
          </button>
          {useIt}
        </div>
      )}
    </>
  );
}

// ---------- the text ----------

type Marks = ReturnType<typeof extras>;

/** A plain box to write in. The same text lies under it in colour, and makes the box as tall as its lines. */
function Write({ text, lines, marks, onChange, focus }: { text: string; lines: Line[]; marks: Marks; onChange?: (text: string) => void; focus: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    box.current!.setSelectionRange(0, 0);
    if (focus) box.current!.focus({ preventScroll: true });
  }, []);
  return (
    <div className="md-in">
      <div className="md-t" aria-hidden="true">
        {text.split('\n').map((line, i) => (
          <Drawn key={i} text={line} lit={lines[i].lit} {...marks[lines[i].was]} />
        ))}
      </div>
      <textarea
        ref={box}
        className="md-t"
        aria-label="Markdown"
        value={text}
        readOnly={!onChange}
        spellCheck={false}
        onChange={(e) => onChange?.(e.target.value)}
      />
    </div>
  );
}

const Drawn = memo(
  function Drawn({ text, lit, comment, look }: { text: string; lit: Line['lit']; comment?: boolean; look?: boolean }) {
    const signs = SIGNS.exec(text)?.[0].length ?? 0;
    const cuts = [...new Set([0, signs, ...lit.flat(), text.length])].sort((a, b) => a - b);
    return (
      <div className={comment ? 'on c-violet' : look ? 'on c-orange' : ''}>
        {(comment || look) && <Icon name={comment ? 'message-square' : 'palette'} />}
        {cuts.slice(1).map((end, i) => {
          const at = cuts[i];
          const name = [at < signs && 'k', lit.some(([from, till]) => at >= from && at < till) && 'newly'].filter(Boolean).join(' ');
          return (
            <span key={at} className={name || undefined}>
              {text.slice(at, end)}
            </span>
          );
        })}
      </div>
    );
  },
  (a, b) => a.text === b.text && a.comment === b.comment && a.look === b.look && String(a.lit) === String(b.lit),
);

function Note({ lines, marks, stuck, locked }: { lines: Line[]; marks: Marks; stuck: boolean; locked: boolean }) {
  const on = lines.flatMap(({ was }) => (marks[was]?.comment || marks[was]?.look ? [marks[was]] : []));
  const [comment, look] = [on.some((m) => m.comment), on.some((m) => m.look)];
  if (stuck)
    return (
      <p role="alert">
        <Icon name="triangle-alert" />
        Zuno can’t read this Markdown. The result shows how it was before. Undo your last change, or write it another way.
      </p>
    );
  if (!on.length) return null;
  const what = comment && look ? 'a comment, a colour or a size' : comment ? 'a comment' : 'a colour, a font or a size';
  const one = on.length === 1;
  const which = one ? 'The marked line' : `The ${on.length} marked lines`;
  return (
    <p>
      {comment && (
        <span className="c-violet">
          <Icon name="message-square" />
        </span>
      )}
      {look && (
        <span className="c-orange">
          <Icon name="palette" />
        </span>
      )}
      <span className="grow">
        Markdown has no sign for {what}. {which}{' '}
        {locked ? `${one ? 'has' : 'have'} one.` : one ? 'keeps its own, unless you change it.' : 'keep theirs, unless you change them.'}
      </span>
    </p>
  );
}

// ---------- what it becomes ----------

const lit = new PluginKey<DecorationSet>('lit');
const Lit = Extension.create({
  name: 'lit',
  addProseMirrorPlugins: () => [
    new Plugin({
      key: lit,
      state: { init: () => DecorationSet.empty, apply: (tr, set: DecorationSet) => tr.getMeta(lit) ?? set.map(tr.mapping, tr.doc) },
      props: { decorations: (state) => lit.getState(state) },
    }),
  ],
});

function See({ result, hidden, fresh }: { result: Result; hidden: boolean; fresh: boolean }) {
  const box = useRef<HTMLElement>(null);
  const [first] = useState(result);
  const [options] = useState(() => ({
    extensions: [...show, Lit],
    content: first.body,
    editable: false,
    textDirection: 'auto' as const,
    editorProps: { attributes: { class: 'type' } },
  }));
  const editor = useEditor({ ...options, immediatelyRender: false });
  /** Where the last change was. */
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const tr = swap(editor.state, editor.schema.nodeFromJSON(result.body));
    tr.mapping.maps[0]?.forEach((_from, _to, now) => setAt(now));
    const words = fresh ? [] : result.lit.map(([from, end]) => Decoration.inline(from, end, { class: 'newly' }));
    editor.view.dispatch(tr.setMeta(lit, DecorationSet.create(tr.doc, words)));
  }, [editor, result]);
  // It follows what someone writes.
  useEffect(() => {
    if (!editor || !at || hidden) return;
    const { top, bottom } = editor.view.coordsAtPos(Math.min(at, editor.state.doc.content.size));
    const view = box.current!.getBoundingClientRect();
    if (top < view.top || bottom > view.bottom) box.current!.scrollTop += top - view.top - view.height / 3;
  }, [editor, result, at, hidden]);

  return (
    <section
      ref={box}
      className="md-r"
      aria-label="Result"
      tabIndex={0}
      hidden={hidden}
      onClick={(e) => {
        const on = e.target as HTMLElement;
        // A link opens in a tab of its own, so it never leads away from what someone is writing.
        const link = on.closest('a');
        if (link) {
          e.preventDefault();
          window.open(link.href, '_blank', 'noopener');
        }
        const code = on.closest<HTMLElement>('[data-code]');
        if (code) pressCode(editor!, code);
      }}
    >
      <h1 className="title" dir="auto" lang={langOf(result.title)}>
        {result.title || 'Untitled'}
      </h1>
      <EditorContent editor={editor} />
    </section>
  );
}
