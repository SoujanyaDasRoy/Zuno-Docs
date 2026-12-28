import { posToDOMRect, type Editor } from '@tiptap/core';
import { AllSelection, NodeSelection, TextSelection } from '@tiptap/pm/state';
import { useEditorState } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import { Fragment, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useMedia } from '../ui/hooks.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { hint, say, useKeys } from '../ui/keys.ts';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Popup } from '../ui/Popup.tsx';
import { shared } from '../ui/shared.ts';
import { toast } from '../ui/Toast.tsx';
import { toolGroups, useHidden, type ToolId } from '../ui/tools.ts';
import { addTable, kindAt, kinds, pickFiles, put } from './blocks.ts';
import { hasLine } from './lines.ts';
import { canNest, nest } from './lists.ts';
import { breakPage } from './pages.ts';
import { BlockMenu } from './Handle.tsx';
import { Tool } from './Tool.tsx';
import { FontMenu, InkMenu, Size, SpaceMenu, useLook } from './Words.tsx';

/** Formatting: a small bar over the selected text in Canvas, and a full toolbar in Pages. A phone has Dock.tsx. */

export type Align = 'start' | 'center' | 'end';
export const aligns: Record<Align, [string, IconName]> = {
  start: ['Align to the start', 'text-align-start'],
  center: ['Center', 'text-align-center'],
  end: ['Align to the end', 'text-align-end'],
};
export const alignAt = (editor: Editor) =>
  (Object.keys(aligns) as Align[]).findLast((a) => editor.isActive({ textAlign: a })) ?? ('start' as Align);

export function useMarks(editor: Editor) {
  useKeys();
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      highlight: e.isActive('highlight'),
      off: !e.can().setMark('bold'),
    }),
  });
  const c = () => editor.chain().focus();
  const tool = (name: 'bold' | 'italic' | 'underline' | 'highlight', icon: IconName, pick: () => unknown) => (
    <Tool icon={icon} label={hint(name[0].toUpperCase() + name.slice(1), name)} on={on[name]} off={on.off} onClick={pick} />
  );
  return {
    bold: tool('bold', 'bold', () => c().toggleBold().run()),
    italic: tool('italic', 'italic', () => c().toggleItalic().run()),
    underline: tool('underline', 'underline', () => c().toggleUnderline().run()),
    highlight: tool('highlight', 'highlighter', () => c().toggleHighlight().run()),
  };
}

/** Moves a list item out, or in under the one above it. */
export function Nest({ editor, size }: { editor: Editor; size?: 20 }) {
  const can = useEditorState({ editor, selector: ({ editor: e }) => ({ out: canNest(e, 'out'), in: canNest(e, 'in') }) });
  return (
    <>
      <Tool icon="indent-decrease" size={size} label="Move a list item out" off={!can.out} onClick={() => nest(editor, 'out')} />
      <Tool icon="indent-increase" size={size} label="Move a list item in" off={!can.in} onClick={() => nest(editor, 'in')} />
    </>
  );
}

export const styleItems = (editor: Editor): MenuItem[] => {
  const now = kindAt(editor);
  return kinds.filter((k) => k.turn).map((k) => ({ text: k.name, icon: k.icon, on: k === now, pick: () => put(editor, k) }));
};

function Style({ editor }: { editor: Editor }) {
  const { name, off } = useEditorState({ editor, selector: ({ editor: e }) => ({ name: kindAt(e).name, off: !hasLine(e.state) }) });
  return (
    <Menu label={`Style: ${name}`} className="btn pick" align="start" disabled={off} items={() => styleItems(editor)}>
      {name}
      <Icon name="chevron-down" size={14} />
    </Menu>
  );
}

/** Whether the box for a link's address is open. A button opens it, and so does a shortcut. */
export const linking = shared(false);
export const addLink = (editor: Editor) =>
  editor.state.selection.empty ? toast('Select some words first, then link them.') : linking.set(true);
/** The box belongs to the words you selected, so it closes when you select something else. */
export function useLinking(place: string) {
  useEffect(() => linking.set(false), [place]);
  return linking.use();
}

/** Asks for an address, then links the selected text to it. */
export function LinkBox({ editor }: { editor: Editor }) {
  const onDone = () => linking.set(false);
  const old: string = editor.getAttributes('link').href ?? '';
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const typed = String(new FormData(e.currentTarget).get('address')).trim();
    const address = /^(https?:|mailto:|tel:|#)/i.test(typed)
      ? typed
      : /^\S+@\S+\.\S+$/.test(typed)
        ? `mailto:${typed}`
        : `https://${typed}`;
    const chain = editor.chain().focus().extendMarkRange('link');
    if (typed) chain.setLink({ href: address }).run();
    else chain.unsetLink().run();
    onDone();
  };
  return (
    <form className="linkbox" onSubmit={submit}>
      <input
        name="address"
        aria-label="Web address"
        placeholder="Paste a web address"
        defaultValue={old}
        autoComplete="off"
        autoFocus
        onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), editor.commands.focus(), onDone())}
      />
      {old && (
        <Tool
          icon="trash-2"
          label="Remove the link"
          onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            onDone();
          }}
        />
      )}
      <button type="submit" className="btn icon" aria-label="Add the link" title="Add the link">
        <Icon name="check" />
      </button>
    </form>
  );
}

/** The bar over selected text. `near` is false once the keyboard has left the text and the bar. */
export function Bubble({ editor, near, onComment }: { editor: Editor; near: boolean; onComment: () => void }) {
  const [held, setHeld] = useState(false);
  const [shut, setShut] = useState('');
  const { picked, caption, listed, from, to } = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { selection } = e.state;
      const text = selection instanceof TextSelection || selection instanceof AllSelection;
      return {
        picked: text && !selection.empty && !e.isActive('codeBlock'),
        caption: e.isActive('figure'),
        listed: e.isActive('listItem') || e.isActive('taskItem'),
        from: selection.from,
        to: selection.to,
      };
    },
  });
  const marks = useMarks(editor);
  const place = `${from}-${to}`;
  const asking = useLinking(place);
  // A tablet puts its own copy and paste bar above the words.
  const touch = useMedia('(pointer: coarse)');

  // Wait until the mouse is let go, so the bar doesn't chase it.
  useEffect(() => {
    const down = (e: PointerEvent) => editor.view.dom.contains(e.target as Node) && setHeld(true);
    const up = () => setHeld(false);
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShut(`${editor.state.selection.from}-${editor.state.selection.to}`);
    };
    const dom = editor.view.dom;
    addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    dom.addEventListener('keydown', keys);
    return () => {
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      dom.removeEventListener('keydown', keys);
    };
  }, [editor]);

  return (
    <AnimatePresence>
      {near && picked && !held && shut !== place && (
        <Popup
          key="bubble"
          className="bubble"
          side={touch ? 'below' : 'above'}
          role="toolbar"
          aria-label="Format the selected text"
          at={() => (editor.isDestroyed || to > editor.state.doc.content.size ? null : posToDOMRect(editor.view, from, to))}
        >
          {asking ? (
            <LinkBox editor={editor} />
          ) : (
            <>
              {!caption && (
                <>
                  <Style editor={editor} />
                  <span className="vsep" />
                  {marks.bold}
                  {marks.italic}
                  {marks.underline}
                  {marks.highlight}
                  <Tool icon="link-2" label={hint('Link', 'link')} on={editor.isActive('link')} onClick={() => addLink(editor)} />
                  <span className="vsep" />
                </>
              )}
              {listed && (
                <>
                  <Nest editor={editor} />
                  <span className="vsep" />
                </>
              )}
              <Tool icon="message-square-plus" label="Comment on the selected text" onClick={onComment}>
                Comment
              </Tool>
            </>
          )}
        </Popup>
      )}
    </AnimatePresence>
  );
}

type ToolbarProps = {
  editor: Editor;
  onComment: () => void;
  onPrint: () => void;
  onSetup: () => void;
  /** True while someone writes in the margins. The tools for the text rest until they are done. */
  writing: boolean;
  onHeads: () => void;
};
/** The toolbar in Pages. It leaves out what you put away in Settings. */
export function Toolbar({ editor, onComment, onPrint, onSetup, writing, onHeads }: ToolbarProps) {
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      undo: e.can().undo(),
      redo: e.can().redo(),
      empty: e.state.selection.empty || e.state.selection instanceof NodeSelection,
      place: `${e.state.selection.from}-${e.state.selection.to}`,
      bullets: e.isActive('bulletList'),
      tasks: e.isActive('taskList'),
      align: alignAt(e),
      aligns: e.can().setTextAlign('center'),
      line: hasLine(e.state),
    }),
  });
  const look = useLook(editor);
  const marks = useMarks(editor);
  const asking = useLinking(now.place);
  const hidden = useHidden();
  // The buttons beside a block follow a mouse. A finger finds the same menu here.
  const touch = useMedia('(pointer: coarse)');
  useKeys();
  const c = () => editor.chain().focus();
  const tools: Record<ToolId, ReactNode> = {
    ...marks,
    undo: <Tool icon="undo-2" label={hint('Undo', 'undo')} off={!now.undo} onClick={() => c().undo().run()} />,
    redo: <Tool icon="redo-2" label={hint('Redo', 'redo')} off={!now.redo} onClick={() => c().redo().run()} />,
    print: <Tool icon="printer" label={`Print or save as PDF (${say('Mod-p')})`} onClick={onPrint} />,
    style: <Style editor={editor} />,
    font: <FontMenu editor={editor} look={look} />,
    size: <Size editor={editor} look={look} />,
    ink: <InkMenu editor={editor} look={look} />,
    align: (
      <Menu
        label={aligns[now.align][0]}
        className="btn icon"
        align="start"
        disabled={!now.aligns}
        items={(Object.keys(aligns) as Align[]).map((a) => ({
          text: aligns[a][0],
          icon: aligns[a][1],
          on: a === now.align,
          pick: () => c().setTextAlign(a).run(),
        }))}
      >
        <Icon name={aligns[now.align][1]} />
      </Menu>
    ),
    space: <SpaceMenu editor={editor} look={look} />,
    bullets: <Tool icon="list" label={hint('Bulleted list', 'bullets')} on={now.bullets} off={!now.line} onClick={() => c().toggleBulletList().run()} />,
    tasks: <Tool icon="list-todo" label={hint('Checklist', 'tasks')} on={now.tasks} off={!now.line} onClick={() => c().toggleTaskList().run()} />,
    indent: <Nest editor={editor} />,
    link: <Tool icon="link-2" label={hint('Link', 'link')} off={now.empty} onClick={() => addLink(editor)} />,
    picture: <Tool icon="image" label="Add a picture or a file" onClick={() => pickFiles(editor)} />,
    table: <Tool icon="table-2" label="Add a table" onClick={() => addTable(editor)} />,
    comment: <Tool icon="message-square-plus" label="Comment on the selected text" off={now.empty} onClick={onComment} />,
    setup: <Tool icon="square-dashed" label="Page setup" onClick={onSetup} />,
    heads: <Tool icon="panel-top" label="Header and footer" on={writing} onClick={onHeads} />,
    break: <Tool icon="separator-horizontal" label="Page break" onClick={() => breakPage(editor)} />,
  };
  return (
    <div className="tools" role="toolbar" aria-label="Formatting">
      {toolGroups
        .map((group) => group.filter(({ id }) => !hidden.includes(id)))
        .filter((group) => group.length)
        .map((group, i) => (
          <Fragment key={group[0].id}>
            {i > 0 && <span className="vsep" />}
            {group.map(({ id }) => (
              <span key={id} inert={writing && id !== 'heads'}>
                {tools[id]}
              </span>
            ))}
          </Fragment>
        ))}
      {touch && (
        <span inert={writing}>
          <BlockMenu editor={editor} />
        </span>
      )}
      <AnimatePresence>
        {asking && !now.empty && (
          <Popup className="bubble" at={() => posToDOMRect(editor.view, editor.state.selection.from, editor.state.selection.to)}>
            <LinkBox editor={editor} />
          </Popup>
        )}
      </AnimatePresence>
    </div>
  );
}
