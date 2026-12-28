import type { Editor } from '@tiptap/core';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { by, who } from '../library/activity.ts';
import { edit, library, newId, useLibrary } from '../library/library.ts';
import { me } from '../library/people.ts';
import { langOf } from '../library/text.ts';
import type { Comment } from '../library/types.ts';
import { ago } from '../library/when.ts';
import { Avatar } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { first } from '../ui/Modal.tsx';
import { spring } from '../ui/motion.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { answer, bringBack, remove, resolve, reword, wordsOf } from './talk.ts';

/** Comments sit beside the words they are about. On narrow screens the same cards open in a sheet. */

/** Marks the selected words and returns the id for a new comment on them. Null if there are none: code, for one, can't hold a comment. */
export function startComment(editor: Editor) {
  const id = newId();
  const { from, to } = editor.state.selection;
  const tr = editor.state.tr.addMark(from, to, editor.schema.marks.comment.create({ id }));
  if (!tr.docChanged) return null;
  // Not an edit to undo: taking it back would leave the comment without its words.
  editor.view.dispatch(tr.setMeta('addToHistory', false));
  return id;
}

/** Removes the mark of a comment that was never written. A deleted one keeps its mark, which shows nothing, so that Undo can find its words. */
export function dropComment(editor: Editor, id: string) {
  const { doc, tr, schema } = editor.state;
  tr.removeMark(0, doc.content.size, schema.marks.comment.create({ id }));
  if (tr.docChanged) editor.view.dispatch(tr.setMeta('addToHistory', false));
}

export const open = (comments: Comment[]) => comments.filter((c) => !c.resolved);

function change(docId: string, how: (comments: Comment[]) => Comment[]) {
  const doc = library().docs.get(docId);
  if (doc) edit(docId, { comments: how(doc.comments) });
}

/** The words a card is about, where it can't stand beside them. Press them to go there. */
const About = ({ words, onShow }: { words: string; onShow: () => void }) =>
  words ? (
    <button type="button" className="about" title="Show these words in the text" onClick={onShow}>
      <span className="cut" dir="auto" lang={langOf(words)}>
        {words}
      </span>
    </button>
  ) : (
    <p className="about">These words were deleted.</p>
  );

type ThreadProps = { docId: string; comment: Comment; onDone?: () => void };
/** What was said, and room to answer. Your own words can be changed and deleted. */
export function Thread({ docId, comment, onDone }: ThreadProps) {
  const people = useLibrary((l) => l.people);
  /** The message you are changing, and the one you changed last. */
  const [writing, setWriting] = useState<number | null>(null);
  const last = useRef<number | null>(null);
  const { id, resolved } = comment;

  const finish = () => {
    change(docId, (all) => resolve(all, id, me));
    toast('Comment resolved', 'Undo', () => change(docId, (all) => resolve(all, id)));
    onDone?.();
  };
  const erase = (at: number) => {
    change(docId, (all) => remove(all, id, at));
    toast('Comment deleted', 'Undo', () => change(docId, (all) => bringBack(all, comment, at)));
    if (!library().docs.get(docId)?.comments.some((c) => c.id === id)) onDone?.();
  };

  return (
    <>
      {!resolved && (
        <button type="button" className="btn ghost sm icon note-x" aria-label="Resolve this comment" title="Resolve" onClick={finish}>
          <Icon name="check" />
        </button>
      )}
      {[comment, ...comment.replies].map((said) => (
        <motion.div key={said.at} className="msg" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
          {'gone' in said && said.gone ? (
            <>
              <span className="was" aria-hidden="true">
                <Icon name="trash-2" size={14} />
              </span>
              <p className="mut">This comment was deleted.</p>
            </>
          ) : (
            <>
              <Avatar {...people[said.by]} size={28} />
              <div>
                <header>
                  <b>{said.by === me ? 'You' : people[said.by].name}</b>
                  <small>
                    {ago(said.at)}
                    {said.changed && ', changed'}
                  </small>
                  {said.by === me && !resolved && writing !== said.at && (
                    <Menu
                      label="Change or delete your comment"
                      className="btn ghost sm icon"
                      autoFocus={last.current === said.at}
                      items={[
                        { text: 'Change', icon: 'pencil', pick: () => setWriting((last.current = said.at)) },
                        { text: 'Delete', icon: 'trash-2', red: true, pick: () => erase(said.at) },
                      ]}
                    >
                      <Icon name="ellipsis" />
                    </Menu>
                  )}
                </header>
                {writing === said.at ? (
                  <Change
                    text={said.text}
                    onClose={() => setWriting(null)}
                    onSave={(text) => change(docId, (all) => reword(all, id, said.at, text))}
                  />
                ) : (
                  <p dir="auto">{said.text}</p>
                )}
              </div>
            </>
          )}
        </motion.div>
      ))}
      {resolved ? (
        <footer>
          {typeof resolved === 'string' ? `Resolved ${by(resolved)}` : 'Resolved'}
          <button type="button" className="btn outline sm" onClick={() => change(docId, (all) => resolve(all, id))}>
            <Icon name="rotate-ccw" size={14} />
            Open again
          </button>
        </footer>
      ) : (
        <Reply
          label={`Reply to ${who(comment.by) === 'You' ? 'yourself' : people[comment.by].name}`}
          onSay={(text) => change(docId, (all) => answer(all, id, { by: me, at: Date.now(), text }))}
        />
      )}
    </>
  );
}

/** Your own words, to write again. */
function Change({ text, onSave, onClose }: { text: string; onSave: (text: string) => void; onClose: () => void }) {
  const [now, setNow] = useState(text);
  const words = now.trim();
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!words) return;
    if (words !== text) onSave(words);
    onClose();
  };
  return (
    <form
      className="again-in"
      onSubmit={save}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Escape') onClose();
        else if (e.key === 'Enter' && !e.shiftKey && e.target instanceof HTMLTextAreaElement) save(e);
        else return;
        // Escape would also close the sheet this is in.
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <textarea
        aria-label="Your comment"
        dir="auto"
        enterKeyHint="done"
        autoFocus
        onFocus={(e) => e.target.setSelectionRange(now.length, now.length)}
        value={now}
        onChange={(e) => setNow(e.target.value)}
      />
      <div className="row">
        <button type="button" className="btn ghost sm" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn primary sm" disabled={!words}>
          Save
        </button>
      </div>
    </form>
  );
}

function Reply({ label, onSay, autoFocus }: { label: string; onSay: (text: string) => void; autoFocus?: boolean }) {
  const [text, setText] = useState('');
  const say = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSay(text.trim());
    setText('');
    // The button goes off now that the box is empty. The cursor stays, or it would go nowhere.
    e.currentTarget.querySelector('input')!.focus();
  };
  return (
    <form className="input reply" onSubmit={say}>
      <input
        aria-label={label}
        placeholder={autoFocus ? 'Write a comment' : 'Reply'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        dir="auto"
        autoComplete="off"
        autoFocus={autoFocus}
        ref={autoFocus ? first : undefined}
      />
      <button type="submit" className={`btn icon ${text.trim() ? 'primary' : 'ghost'}`} aria-label="Send" title="Send" disabled={!text.trim()}>
        <Icon name="arrow-up" />
      </button>
    </form>
  );
}

/** The card for a comment that isn't written yet. */
export function Draft({ docId, id, onDone, onDrop }: { docId: string; id: string; onDone: () => void; onDrop: () => void }) {
  const you = useLibrary((l) => l.people[me]);
  return (
    <div className="draft" onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onDrop())}>
      <div className="msg">
        <Avatar {...you} size={28} />
        <header>
          <b>You</b>
          <button type="button" className="btn ghost sm" onClick={onDrop}>
            Cancel
          </button>
        </header>
      </div>
      <Reply
        label="Your comment"
        autoFocus
        onSay={(text) => {
          change(docId, (all) => [...all, { id, by: me, at: Date.now(), text, replies: [] }]);
          onDone();
        }}
      />
    </div>
  );
}

export type Tab = 'open' | 'resolved';
type TalkProps = {
  docId: string;
  editor: Editor;
  /** All of them, resolved or not. */
  comments: Comment[];
  tab: Tab;
  onTab: (tab: Tab) => void;
  /** Goes to the words of a comment. */
  onShow: (id: string) => void;
};

function Tabs({ comments, tab, onTab }: Pick<TalkProps, 'comments' | 'tab' | 'onTab'>) {
  const many = open(comments).length;
  const say = (text: string, n: number) => (
    <>
      {text} <span className="num">{n}</span>
    </>
  );
  return (
    <Segmented
      label="Which comments"
      value={tab}
      onPick={onTab}
      options={[
        { value: 'open', text: say('Open', many) },
        { value: 'resolved', text: say('Resolved', comments.length - many) },
      ]}
    />
  );
}

const Nothing = ({ tab }: { tab: Tab }) => (
  <p className="hint">
    <Icon name={tab === 'open' ? 'message-square-plus' : 'check'} size={20} />
    {tab === 'open' ? 'Select some words in the text to say something about them.' : 'Comments go here when you resolve them.'}
  </p>
);

/** The comments under each other, in the order of the text. Each says which words it is about. */
function List({ docId, editor, comments, tab, onShow }: Omit<TalkProps, 'onTab'>) {
  const people = useLibrary((l) => l.people);
  const words = wordsOf(editor.state.doc);
  const order = [...words.keys()];
  const those = comments.filter((c) => !c.resolved === (tab === 'open')).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  if (!those.length) return <Nothing tab={tab} />;
  return those.map((c) => (
    <section key={c.id} className={`note c-${people[c.by].hue}`} aria-label={`Comment by ${people[c.by].name}`}>
      <About words={words.get(c.id) ?? ''} onShow={() => onShow(c.id)} />
      <Thread docId={docId} comment={c} />
    </section>
  ));
}

/** All comments, for windows with no room beside the text. */
export const Talk = (props: TalkProps) => (
  <>
    <Tabs {...props} />
    <List {...props} />
  </>
);

type NotesProps = TalkProps & {
  draft: string | null;
  active: string | null;
  onActive: (id: string | null) => void;
  onDone: () => void;
  onDrop: () => void;
};

/** Room for the two tabs at the top of the column. */
const TOP = 48;

/** The column beside the page. Each open comment lines up with its words, and they make room for each other. */
export function Notes({ draft, active, onActive, onDone, onDrop, ...talk }: NotesProps) {
  const { docId, editor, tab } = talk;
  const people = useLibrary((l) => l.people);
  const column = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<Record<string, number>>({});
  const comments = tab === 'open' ? open(talk.comments) : [];
  const ids = [tab, ...comments.map((c) => c.id), ...(draft ? [draft] : [])].join();
  const words = wordsOf(editor.state.doc);

  const line = useCallback(() => {
    const el = column.current;
    if (!el) return;
    const zoom = el.parentElement!.getBoundingClientRect().width / el.parentElement!.offsetWidth || 1;
    const start = el.getBoundingClientRect().top;
    const cards = [...el.querySelectorAll<HTMLElement>('[data-id]')].map((card) => {
      const id = card.dataset.id!;
      const at = editor.view.dom.querySelector(`[data-comment="${id}"]`);
      return { id, height: card.offsetHeight, want: at ? (at.getBoundingClientRect().top - start) / zoom - 14 : 0 };
    });
    cards.sort((a, b) => a.want - b.want);
    // The card you are working with keeps its place. Those before it move up, those after it move down.
    const pin = Math.max(
      0,
      cards.findIndex((c) => c.id === (draft ?? active)),
    );
    const next: Record<string, number> = {};
    let edge = -Infinity;
    for (const c of cards.slice(pin)) edge = (next[c.id] = Math.max(c.want, edge)) + c.height + 12;
    edge = cards.length ? next[cards[pin].id] : 0;
    for (const c of cards.slice(0, pin).reverse()) edge = next[c.id] = Math.min(c.want, edge - c.height - 12);
    // None of them goes over the tabs.
    edge = TOP;
    for (const c of cards) edge = (next[c.id] = Math.max(next[c.id], edge)) + c.height + 12;
    setTops((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
  }, [editor, draft, active]);

  useLayoutEffect(line, [line, ids]);
  useEffect(() => {
    // Typing, folding the sidebar, late fonts and longer threads all move things.
    const moved = new ResizeObserver(line);
    moved.observe(editor.view.dom);
    for (const card of column.current?.querySelectorAll('[data-id]') ?? []) moved.observe(card);
    // The spaces between pages are written on the sheet. One can shrink while another part of the text grows, and the height stays the same.
    const shared = new MutationObserver(line);
    shared.observe(editor.view.dom.closest('.sheet')!, { attributeFilter: ['style'] });
    editor.on('update', line);
    return () => {
      moved.disconnect();
      shared.disconnect();
      editor.off('update', line);
    };
  }, [editor, line, ids]);

  const card = (id: string, hue: string, label: string, inside: ReactNode) => (
    <motion.aside
      key={id}
      data-id={id}
      className={`note c-${hue}`}
      aria-label={label}
      initial={{ opacity: 0, x: 24, y: tops[id] ?? TOP }}
      animate={{ opacity: tops[id] === undefined ? 0 : 1, x: id === (draft ?? active) ? -10 : 0, y: tops[id] ?? TOP }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.16 } }}
      transition={spring}
      onPointerDown={() => onActive(id)}
      onFocus={() => onActive(id)}
    >
      {inside}
    </motion.aside>
  );
  return (
    <div ref={column} className="notes">
      <Tabs {...talk} />
      {tab === 'resolved' ? (
        <div className="old">
          <List {...talk} />
        </div>
      ) : (
        <>
          {!comments.length && !draft && <Nothing tab="open" />}
          <AnimatePresence>
            {comments.map((c) =>
              card(
                c.id,
                people[c.by].hue,
                `Comment by ${people[c.by].name}`,
                <>
                  {!words.has(c.id) && <About words="" onShow={() => {}} />}
                  <Thread docId={docId} comment={c} />
                </>,
              ),
            )}
            {draft && card(draft, people[me].hue, 'New comment', <Draft docId={docId} id={draft} onDone={onDone} onDrop={onDrop} />)}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
