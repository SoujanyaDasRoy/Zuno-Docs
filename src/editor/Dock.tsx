import type { Editor } from '@tiptap/core';
import { Selection, TextSelection } from '@tiptap/pm/state';
import { useEditorState } from '@tiptap/react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type MouseEvent } from 'react';
import { useLift } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { spring } from '../ui/motion.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { Big, Tray } from '../ui/Tray.tsx';
import { addBelow, blockAt, copyBlock, kindAt, kinds, kindsHere, moveBlock, pickFiles, picking, removeBlock, turnBlock } from './blocks.ts';
import { addLink, alignAt, aligns, LinkBox, linking, Nest, styleItems, useLinking, useMarks, type Align } from './Format.tsx';
import { BlockMenu } from './Handle.tsx';
import { hasLine } from './lines.ts';
import { startsPage, turnPage } from './pages.ts';
import { tabling } from './Table.tsx';
import { Tool } from './Tool.tsx';
import { FontMenu, InkRow, Size, Spacing, useLook } from './Words.tsx';
import { space, spacings } from './words.ts';

/** The phone's tools: a bar above the keyboard, and panels that take the keyboard's place. */

/** The place in the text nearest to a place on the screen. */
export const placeAt = (editor: Editor, x: number, y: number) => {
  const { left, top, right, bottom } = editor.view.dom.getBoundingClientRect();
  const at = { left: Math.max(left + 1, Math.min(x, right - 1)), top: Math.max(top + 1, Math.min(y, bottom - 1)) };
  return editor.view.posAtCoords(at)?.pos ?? 0;
};
/** The place in the text where the cursor is, or if that is out of sight, the place in the middle of the screen. */
export const inSight = (editor: Editor) => {
  const { left, top, bottom, width, height } = editor.view.dom.closest('.stage')!.getBoundingClientRect();
  const { head } = editor.state.selection;
  const cursor = editor.view.coordsAtPos(head);
  return cursor.top > top && cursor.bottom < bottom ? head : placeAt(editor, left + width / 2, top + height / 2);
};

/** While a panel is open the keyboard stays away, and the words you picked stay marked. Afterwards it comes back if it was there. */
function useQuiet(editor: Editor, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const text = editor.view.dom as HTMLElement;
    const wrote = editor.isFocused;
    /** A phone looks at this only when you enter the text, so leave and enter it again. */
    const enter = (inputMode: string) => {
      text.inputMode = inputMode;
      text.blur();
      editor.view.focus();
    };
    enter('none');
    return () => {
      if (editor.isDestroyed) return;
      if (wrote) return enter('');
      text.inputMode = '';
      text.blur();
    };
  }, [editor, open]);
}

type Props = { editor: Editor; phone: boolean; paged: boolean; onComment: () => void };

/** Always seven buttons, within reach of a thumb. The two in the middle follow what you are doing. */
export function Dock({ editor, phone, paged, onComment }: Props) {
  const lift = useLift();
  const [open, setOpen] = useState<'style' | 'block' | null>(null);
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { selection } = e.state;
      return {
        place: `${selection.from}-${selection.to}`,
        doing:
          selection instanceof TextSelection && !selection.empty && !e.isActive('codeBlock')
            ? 'words'
            : phone && e.isActive('table')
              ? 'table'
              : e.isActive('listItem') || e.isActive('taskItem')
                ? 'list'
                : 'plain',
        undo: e.can().undo(),
        line: hasLine(e.state),
        link: e.can().setLink({ href: '#' }),
        tasks: e.can().toggleTaskList(),
      } as const;
    },
  });
  const asking = useLinking(now.place);
  useQuiet(editor, !!open);
  useEffect(() => {
    if (open !== 'block') return;
    // Draws the line around the block, and later takes it away.
    const ring = (on: boolean) => {
      picking.set(on);
      if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr);
    };
    ring(true);
    return () => ring(false);
  }, [editor, open]);

  /** What you change next is what you are looking at, not where the cursor was long ago. */
  const look = () => {
    const { selection, doc, tr } = editor.state;
    if (selection.empty) editor.view.dispatch(tr.setSelection(Selection.near(doc.resolve(inSight(editor)))));
  };
  const show = (panel: typeof open) => {
    look();
    setOpen(panel);
  };
  const c = () => editor.chain().focus();
  const words: MenuItem[] = [
    { text: 'Bold', icon: 'bold', on: editor.isActive('bold'), pick: () => c().toggleBold().run() },
    { text: 'Italic', icon: 'italic', on: editor.isActive('italic'), pick: () => c().toggleItalic().run() },
    { text: 'Underline', icon: 'underline', on: editor.isActive('underline'), pick: () => c().toggleUnderline().run() },
    { text: 'Highlight', icon: 'highlighter', on: editor.isActive('highlight'), pick: () => c().toggleHighlight().run() },
    'line',
  ];
  const picture = <Tool icon="image" size={20} label="Add a picture or a file" onClick={() => pickFiles(editor)} />;
  return (
    <>
      <motion.div className="dock" role="toolbar" aria-label="Editing" initial={{ y: 90 }} animate={{ y: -lift }} transition={spring}>
        <Menu
          label="Add a block"
          className="btn icon"
          items={() => kindsHere().map((k) => ({ text: k.name, icon: k.icon, pick: () => addBelow(editor, k) }))}
        >
          <Icon name="plus" size={20} />
        </Menu>
        {phone ? (
          <Tool icon="a-large-small" size={20} label="Text style" off={!now.line} onClick={() => show('style')} />
        ) : (
          <Menu label="Text style" className="btn icon" disabled={!now.line} items={() => [...words, ...styleItems(editor)]}>
            <Icon name="a-large-small" size={20} />
          </Menu>
        )}
        {now.doing === 'words' && (
          <>
            <Tool icon="link-2" size={20} label="Link" off={!now.link} onClick={() => addLink(editor)} />
            <Tool icon="message-square-plus" size={20} label="Comment on the selected words" onClick={onComment} />
          </>
        )}
        {now.doing === 'table' && (
          <>
            <Tool icon="table-2" size={20} label="Change the table" onClick={() => tabling.set(true)} />
            {picture}
          </>
        )}
        {now.doing === 'list' && <Nest editor={editor} size={20} />}
        {now.doing === 'plain' && (
          <>
            <Tool icon="list-todo" size={20} label="Checklist" off={!now.tasks} onClick={() => c().toggleTaskList().run()} />
            {picture}
          </>
        )}
        {phone ? (
          <Tool icon="grip-vertical" size={20} label="This block" onClick={() => show('block')} />
        ) : (
          <BlockMenu editor={editor} size={20} />
        )}
        <Tool icon="undo-2" size={20} label="Undo" off={!now.undo} onClick={() => editor.commands.undo()} />
        <Tool
          icon="keyboard"
          size={20}
          label="Show or hide the keyboard"
          onClick={() => {
            if (editor.isFocused) return editor.commands.blur();
            look();
            editor.commands.focus();
          }}
        />
      </motion.div>
      <AnimatePresence>
        {open === 'style' && <StyleTray key="style" editor={editor} onClose={() => setOpen(null)} />}
        {open === 'block' && <BlockTray key="block" editor={editor} paged={paged} onClose={() => setOpen(null)} />}
        {phone && asking && (
          <Tray
            key="link"
            label="Link"
            onClose={() => {
              linking.set(false);
              editor.commands.focus();
            }}
          >
            <LinkBox editor={editor} />
          </Tray>
        )}
      </AnimatePresence>
    </>
  );
}

type TrayProps = { editor: Editor; onClose: () => void };
/** Pressing something in a panel leaves the cursor in the text. */
const stay = (e: MouseEvent) => !(e.target as Element).closest('input') && e.preventDefault();

/** How the words look: their style, font, size and colour, and how their lines stand. */
function StyleTray({ editor, onClose }: TrayProps) {
  const look = useLook(editor);
  const marks = useMarks(editor);
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ kind: kindAt(e).name, align: alignAt(e), turns: e.can().setTextAlign('center') }),
  });
  return (
    <Tray label="Text style" onClose={onClose} about={() => void editor.commands.scrollIntoView()}>
      <div className="pile" onMouseDown={stay}>
        <div className="halves">
          <Menu label={`Style: ${now.kind}`} className="btn outline" head={<b>Style</b>} items={() => styleItems(editor)}>
            <span className="cut">{now.kind}</span>
            <Icon name="chevron-down" />
          </Menu>
          <FontMenu editor={editor} look={look} big />
        </div>
        <fieldset className="halves" disabled={!look.can}>
          <div className="marks">
            {marks.bold}
            {marks.italic}
            {marks.underline}
            {marks.highlight}
          </div>
          <Size editor={editor} look={look} />
        </fieldset>
        <fieldset disabled={!look.can}>
          <InkRow editor={editor} look={look} />
        </fieldset>
        <div className="halves">
          <fieldset disabled={look.lines === undefined}>
            <Segmented
              label="Line spacing"
              value={look.lines === undefined ? '' : (look.lines ?? 'plain')}
              options={spacings.map(({ id, name }) => ({ value: id ?? 'plain', name, text: <Spacing id={id} /> }))}
              onPick={(id) => editor.view.dispatch(space(editor.state, id === 'plain' ? null : id))}
            />
          </fieldset>
          <fieldset disabled={!now.turns}>
            <Segmented
              label="Where the lines start"
              value={now.align}
              options={(Object.keys(aligns) as Align[]).map((a) => ({ value: a, name: aligns[a][0], icon: aligns[a][1] }))}
              onPick={(a) => editor.commands.setTextAlign(a)}
            />
          </fieldset>
        </div>
      </div>
    </Tray>
  );
}

/** Moves and changes a whole block. Tapping another one picks that one instead. */
function BlockTray({ editor, paged, onClose }: TrayProps & { paged: boolean }) {
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { doc } = e.state;
      const pos = blockAt(e);
      const node = doc.nodeAt(pos);
      const index = doc.resolve(pos).index(0);
      if (!node) return null;
      const { name } = node.type;
      return {
        pos,
        /** A picture, a table or an equation can't become a paragraph. */
        kind: node.isAtom || name === 'figure' || name === 'table' ? null : kindAt(e).name,
        first: !index,
        last: index === doc.childCount - 1,
        turned: startsPage(doc, pos),
        turns: paged && name !== 'pageBreak',
      };
    },
  });
  const pos = now?.pos;
  const about = () => (pos === undefined ? null : (editor.view.nodeDOM(pos) as Element | null));
  // It may have moved.
  useEffect(() => void about()?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), [pos, now?.turned]);
  if (!now || pos === undefined) return null;
  return (
    <Tray label="This block" onClose={onClose} about={about}>
      <div className="pile" onMouseDown={stay}>
        <div className="slabs">
          <Big icon="arrow-up" text="Move up" off={now.first} onClick={() => moveBlock(editor, pos, -1)} />
          <Big icon="arrow-down" text="Move down" off={now.last} onClick={() => moveBlock(editor, pos, 1)} />
          <Big icon="copy" text="Duplicate" onClick={() => copyBlock(editor, pos)} />
          <Big
            icon="trash-2"
            text="Delete"
            red
            onClick={() => {
              removeBlock(editor, pos);
              // The bar is back then, with its button to undo it.
              onClose();
            }}
          />
        </div>
        {now.kind && (
          <>
            <h3 className="lab">Change it to</h3>
            <div className="nine" role="group" aria-label="Change it to">
              {kinds
                .filter((k) => k.turn)
                .map((k) => (
                  <button key={k.name} type="button" aria-pressed={k.name === now.kind} onClick={() => turnBlock(editor, pos, k)}>
                    <Icon name={k.icon} size={20} />
                    {k.name}
                  </button>
                ))}
            </div>
          </>
        )}
        {now.turns && (
          <label className="pair">
            Start on a new page
            <input type="checkbox" role="switch" className="switch" checked={now.turned} onChange={() => turnPage(editor, pos)} />
          </label>
        )}
      </div>
    </Tray>
  );
}
