import { Extension, InputRule, type Editor as Tiptap } from '@tiptap/core';
import { Placeholder } from '@tiptap/extensions';
import { Plugin, Selection, TextSelection } from '@tiptap/pm/state';
import { EditorContent, useEditor, type UseEditorOptions } from '@tiptap/react';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, type ComponentType, type CSSProperties, type DragEvent, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { edit, library, nameOf, save, settle, twinOf, typed, useLibrary } from '../library/library.ts';
import { docIn, to } from '../library/links.ts';
import { folderOf, isLive, pathOf } from '../library/places.ts';
import { count, langOf, linesOf } from '../library/text.ts';
import type { Doc, Fact, Heads, Piece } from '../library/types.ts';
import { daysLeft } from '../library/when.ts';
import { FolderMark } from '../ui/bits.tsx';
import { covered, useMedia, useStored } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { pressed, retired } from '../ui/keys.ts';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Modal } from '../ui/Modal.tsx';
import { bouncy, quick, spring } from '../ui/motion.ts';
import { fit, plain, type Paper } from '../ui/paper.ts';
import { Segmented } from '../ui/Segmented.tsx';
import { toast } from '../ui/Toast.tsx';
import { About, AboutSide } from './About.tsx';
import { Below, type Look } from './Below.tsx';
import { addFiles, blockAt, kinds, moveBlock, picking, put, ringed } from './blocks.ts';
import { FileTools } from './Card.tsx';
import { LanguageBox, pressCode } from './Code.tsx';
import { Draft, dropComment, Notes, open as openOnes, startComment, Talk, Thread, type Tab } from './Comments.tsx';
import { jumpTo } from './contents.ts';
import { DownloadDialog, MarkdownDialog, PageSetup, PageTools } from './Dialogs.tsx';
import { Dock, inSight, placeAt } from './Dock.tsx';
import { addLink, Bubble, Toolbar } from './Format.tsx';
import { isFormula } from './formula.ts';
import { addFormula, FormulaBox, writeFormula } from './FormulaBox.tsx';
import { Handle } from './Handle.tsx';
import { plainHeads, roomy } from './heads.ts';
import { firstLine } from './lines.ts';
import { slips } from './open.ts';
import { Outline, OutlineCard } from './Outline.tsx';
import { breakPage, Pages, sheetOf, showPages, startsOf } from './pages.ts';
import { Picker, Pickers } from './Picker.tsx';
import { Cropping, Describe, PictureTools } from './Picture.tsx';
import { TableTools, TableTray } from './Table.tsx';
import { Printer } from './Print.tsx';
import { Saved } from './Saved.tsx';
import { Edge, edges, HeadsCard, HeadsSheet, Papers, Ruler, type Trial } from './Sheets.tsx';
import { show } from './show.tsx';
import { Receipt, shutSlip, SlipTray } from './Slip.tsx';
import { Tool } from './Tool.tsx';
import { Details, Title } from './Top.tsx';

type Props = {
  doc: Doc;
  phone: boolean;
  /** The button that opens and closes the sidebar. */
  toggle: ReactNode;
  /** Shows and changes facts of your own. */
  Facts: ComponentType<{ facts?: Fact[]; change: (to: (facts: Fact[]) => Fact[]) => void }>;
  Preview: Look;
  onShare: (doc: Doc) => void;
  onMove: (doc: Doc) => void;
  onBin: (doc: Doc) => void;
  onPutBack: (doc: Doc) => void;
  onErase: (doc: Doc) => void;
  onDuplicate: (doc: Doc) => void;
  /** Makes a template of a document, or gives a template another name. */
  onTemplate: (doc: Doc) => void;
  onBack: () => void;
};

const titleBox = (editor: Tiptap) => editor.view.dom.closest('.sheet')?.querySelector('textarea');
/** Going up from the first line leads to the title. */
const upToTitle = (editor: Tiptap) => {
  const { selection, doc } = editor.state;
  if (!selection.empty || TextSelection.atStart(doc).$from.parent !== selection.$from.parent) return false;
  titleBox(editor)?.focus();
  return true;
};
const Keys = Extension.create({
  name: 'keys',
  addKeyboardShortcuts: () => ({
    ArrowUp: ({ editor }) => editor.view.endOfTextblock('up') && upToTitle(editor),
    Enter: ({ editor }) => writeFormula(editor),
    // To the bar over a picture, a table or some words, or else to the one at the top.
    'Alt-F10': () => {
      const bar = ['.kit', '.bubble', '.tools'].map((name) => document.querySelector<HTMLElement>(`.edit ${name} button:enabled`)).find(Boolean);
      bar?.focus();
      return !!bar;
    },
    Backspace: ({ editor }) =>
      editor.isActive('paragraph') &&
      !editor.state.selection.$from.parent.content.size &&
      editor.state.doc.childCount === 1 &&
      upToTitle(editor),
  }),
  // Two dollar signs on an empty line start an equation.
  addInputRules() {
    const { editor } = this;
    return [
      new InputRule({
        find: /^\$\$$/,
        handler: ({ state, range }) => {
          state.tr.delete(range.from, range.to);
          queueMicrotask(() => addFormula(editor));
        },
      }),
    ];
  },
});

/** The shortcuts on the Keyboard page of Settings. It comes before the editor's own, which only know the keys they started with. */
const Shortcuts = Extension.create({
  name: 'shortcuts',
  priority: 2000,
  addProseMirrorPlugins() {
    const { editor } = this;
    const c = () => editor.chain().focus();
    const make = (name: string) => put(editor, kinds.find((k) => k.name === name)!);
    const run: Record<string, () => unknown> = {
      bold: () => c().toggleBold().run(),
      italic: () => c().toggleItalic().run(),
      underline: () => c().toggleUnderline().run(),
      strike: () => c().toggleStrike().run(),
      highlight: () => c().toggleHighlight().run(),
      code: () => c().toggleCode().run(),
      link: () => addLink(editor),
      text: () => make('Text'),
      heading: () => make('Heading'),
      small: () => make('Small heading'),
      tasks: () => make('Checklist'),
      bullets: () => make('Bulleted list'),
      steps: () => make('Numbered list'),
      quote: () => make('Quote'),
      up: () => moveBlock(editor, blockAt(editor), -1),
      down: () => moveBlock(editor, blockAt(editor), 1),
      undo: () => editor.commands.undo(),
      redo: () => editor.commands.redo(),
    };
    return [
      new Plugin({
        props: {
          handleKeyDown: (_, e) => {
            const id = pressed(e);
            if (id) run[id]?.();
            return !!id || retired(e);
          },
        },
      }),
    ];
  },
});

const extensions = [
  ...show,
  Keys,
  Shortcuts,
  Pickers,
  Placeholder.configure({
    includeChildren: true,
    placeholder: ({ node, editor }) =>
      node.type.name === 'heading'
        ? 'Heading'
        : node.type.name === 'figure'
          ? 'Add a caption'
          : editor.isActive('table') || editor.isActive('codeBlock')
            ? ''
            : 'Write, or type / to add something',
  }),
];

/** Where someone was writing when this tab had to move to its own version of the document, and what they typed before that one was up. */
let cursor: { id: string; from: number; to: number; keys: string } | undefined;
const hear = (e: KeyboardEvent) => {
  if (cursor && e.key.length === 1 && !e.ctrlKey && !e.metaKey) cursor.keys += e.key;
};

export default function Editor({ doc, phone, toggle, Facts, Preview, onShare, onMove, onBin, onPutBack, onErase, onDuplicate, onTemplate, onBack }: Props) {
  const people = useLibrary((l) => l.people);
  const folder = useLibrary((l) => folderOf(doc, l));
  /** The documents this one is a page inside of. */
  const path = pathOf(doc, useLibrary((l) => l.docs));
  const split = useLibrary((l) => l.split);
  const paged = doc.view === 'pages';
  const touch = useMedia('(pointer: coarse)');
  const hue = doc.binned ? 'grey' : (folder?.hue ?? 'grey');

  const [heights, setHeights] = useState<number[]>([]);
  const [broken, setBroken] = useState(false);
  /** Whether the text can only be read. */
  const fixed = !!doc.binned || broken;
  /** Whether it is a document people work in, and not a template or something in the bin. */
  const plainDoc = isLive(doc);
  const [near, setNear] = useState(false);
  /** Whether the comments stand beside the text. Until you choose, they do if any are open. */
  const [talk, setTalk] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('open');
  const [outline, setOutline] = useStored('outline', false);
  /** Whether the details stand beside the text. */
  const [about, setAbout] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'markdown' | 'download' | 'tools' | 'paper' | 'heads' | 'outline' | null>(null);
  const [zoom, setZoom] = useState(1);
  /** On a phone, Pages shows whole sheets until you come close to write. An empty document starts close, with the cursor in its title. */
  const [close, setClose] = useState(!doc.title && !linesOf(doc.body).length);
  const [flipped, setFlipped] = useState(false);
  const [trial, setTrial] = useState<Trial | null>(null);
  /** The page whose margins someone is writing in. */
  const [margins, setMargins] = useState<number | null>(null);
  /** How often someone asked to print, and the name for the PDF if they gave one. */
  const [prints, ask] = useReducer((now: { times: number; name?: string }, name?: string) => ({ times: now.times + 1, name }), { times: 0 });
  const stage = useRef<HTMLElement>(null);
  const [column, animate] = useAnimate<HTMLDivElement>();

  // Where to save. It changes only when this tab moves to its own version of the document.
  const target = useRef(doc.id);
  target.current = split?.from === doc.id ? split.copy : doc.id;
  /** The text this editor last loaded or wrote, to notice when another tab brings a newer one. */
  const own = useRef<Piece>(doc.body);
  const live = useRef<Tiptap | null>(null);

  const paper = fit(trial?.paper ?? doc.paper ?? plain);
  const heads = doc.heads ?? plainHeads;
  /** Pages on a phone: whole sheets as wide as the screen, or close up with lines that fit it. */
  const whole = paged && phone && !close && !doc.binned;
  const upClose = paged && phone && close && !doc.binned;
  /** Whether the text lies on real sheets of paper. */
  const sheets = whole || (paged && !phone);
  const sheet = sheetOf(roomy(paper, heads), whole ? 34 : 20);
  const writing = paged && !phone && margins !== null;
  const setPaper = (next: Paper) => edit(target.current, { paper: next });
  const setHeads = (change: Partial<Heads>) => edit(target.current, { heads: { ...heads, ...change } });

  /** Set when a document holds something this version can't read. It is shown, but never saved, or the unreadable part would be lost. */
  const faulty = useRef(false);

  // Made once. The library compares these on every render, and would set the editor up again if they were new each time.
  const [options] = useState<UseEditorOptions>(() => ({
    extensions: [...extensions, Pages.configure({ onPages: setHeights })],
    content: doc.body,
    editable: !doc.binned,
    textDirection: 'auto',
    enableContentCheck: true,
    onContentError: () => {
      faulty.current = true;
      setBroken(true);
    },
    // The cursor starts in the first line. The tools can do nothing with a picture or a contents list above it.
    onCreate: ({ editor: e }) => {
      const first = firstLine(e.state.doc);
      if (first && !e.isFocused) e.commands.setTextSelection(first);
    },
    onUpdate: ({ editor: e }) => !faulty.current && typed(target.current, () => (own.current = e.getJSON() as Piece)),
    editorProps: {
      decorations: ringed,
      attributes: { class: 'type', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Document text', spellcheck: 'true' },
      // The editor doesn't know that a bar lies over the last lines. The styles do: they keep that much room free.
      handleScrollToSelection: (view) => {
        const room = stage.current!;
        const free = room.getBoundingClientRect().bottom - covered() - parseFloat(getComputedStyle(room).scrollPaddingBottom);
        const below = view.coordsAtPos(view.state.selection.head).bottom - free;
        if (below > 0) room.scrollTop += below;
        return false;
      },
      handlePaste: (_, event) => {
        const files = [...(event.clipboardData?.files ?? [])];
        if (!files.length || event.clipboardData!.types.includes('text/html')) return false;
        void addFiles(live.current!, files);
        return true;
      },
      handleDrop: (view, event, _, moved) => {
        if (moved || !event.dataTransfer) return false;
        const $at = view.state.doc.resolve(view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.doc.content.size);
        // Not into a caption, but under its picture.
        const at = $at.parent.type.name === 'figure' ? $at.after() : $at.pos;
        const files = [...event.dataTransfer.files];
        const linked = docIn(event.dataTransfer.getData('text/uri-list'));
        if (files.length) void addFiles(live.current!, files, at);
        else if (linked)
          live
            .current!.chain()
            .focus()
            .insertContentAt(at, { type: 'docLink', attrs: { id: linked } })
            .run();
        else return false;
        return true;
      },
      handleClickOn: (view, _, node, pos, event) => {
        if (picking.get()) return false;
        if (isFormula(node)) return writeFormula(live.current!, pos);
        // Pressing a picture or a card has selected it already (figure.ts, Card.tsx).
        if (view.editable && (node.type.name === 'file' || (node.type.name === 'figure' && (event.target as Element).closest('.fig-b')))) return true;
        if (node.type.name !== 'pageBreak' || !view.editable || !(event.target as Element).closest('button')) return false;
        view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize));
        toast('Page break removed', 'Undo', () => live.current!.commands.undo());
        return true;
      },
    },
  }));
  // Null for the first moment. Made any earlier, the library may throw the editor away before the page is up.
  const editor = useEditor({ ...options, immediatelyRender: false });
  live.current = editor;

  useEffect(() => {
    if (!doc.binned) save(doc.id, { opened: Date.now() });
    return () => settle(target.current);
  }, [doc.id]);
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!fixed && !whole, false);
    for (const box of editor.view.dom.querySelectorAll<HTMLInputElement>('.check')) box.disabled = !editor.isEditable;
  }, [editor, fixed, whole]);
  useEffect(() => {
    if (editor) showPages(editor, sheets ? sheet : upClose ? 'near' : null);
  }, [editor, sheets, upClose, JSON.stringify(sheet)]);
  useEffect(() => {
    if (!editor || split?.from === doc.id || doc.body === own.current) return;
    const changed = JSON.stringify(doc.body) !== JSON.stringify(own.current);
    own.current = doc.body;
    if (!changed) return;
    // The new text puts the cursor at the top, in the middle of someone's sentence.
    const { from, to } = editor.state.selection;
    editor.chain().setContent(doc.body, { emitUpdate: false }).setTextSelection({ from, to }).run();
  }, [editor, doc.body, doc.id, split]);
  // When this tab moves to its own version, the last words and the cursor come along. Otherwise the next ones would go nowhere.
  useLayoutEffect(
    () => () => {
      const e = live.current;
      if (target.current === doc.id || !e) return;
      if (e.view.hasFocus()) {
        cursor = { id: target.current, from: e.state.selection.from, to: e.state.selection.to, keys: '' };
        document.addEventListener('keydown', hear);
      }
      settle(target.current);
      save(target.current, {});
    },
    [doc.id],
  );
  useEffect(() => {
    if (!editor || cursor?.id !== doc.id) return;
    // The focus comes a moment later. Until then, keep hearing what is typed.
    const land = () => {
      document.removeEventListener('keydown', hear);
      const typed = cursor?.keys;
      cursor = undefined;
      if (typed) editor.commands.insertContent(typed);
    };
    editor.once('focus', land);
    editor.chain().setTextSelection({ from: cursor.from, to: cursor.to }).focus(undefined, { scrollIntoView: false }).run();
  }, [editor]);
  const takeAway = () => {
    settle(target.current);
    setDialog('download');
  };

  // In a window narrower than the paper, start zoomed out so the whole width shows. On a phone it always does.
  const widest = () => Math.floor(((stage.current!.offsetWidth - 32) / sheet.width) * 100) / 100;
  useLayoutEffect(() => {
    if (!sheets) return;
    const room = stage.current!;
    if (!whole) {
      shrunk.current = { from: 1, to: Math.min(1, widest()) };
      return setZoom(shrunk.current.to);
    }
    const fill = () => setZoom((room.offsetWidth - 24) / sheet.width);
    fill();
    const turned = new ResizeObserver(fill);
    turned.observe(room);
    return () => turned.disconnect();
  }, [sheets, whole, sheet.width]);

  // The details take room from the page. If it doesn't fit any more, it shrinks until you close them.
  const shrunk = useRef({ from: 1, to: 1 });
  useLayoutEffect(() => {
    if (!sheets || whole) return;
    if (about) shrunk.current = { from: zoom, to: Math.min(zoom, widest()) };
    // You may have chosen another size meanwhile. That one stays.
    if (about || zoom === shrunk.current.to) setZoom(Math.min(shrunk.current.from, widest()));
  }, [about]);

  // The view changes from here, or from the search box.
  const was = useRef(doc.view);
  useLayoutEffect(() => {
    if (was.current === doc.view) return;
    was.current = doc.view;
    setFlipped(true);
    setClose(false);
    stage.current!.scrollTop = 0;
    void animate(column.current, { opacity: [0, 1], y: [18, 0] }, { duration: 0.32, ease: 'easeOut' });
  }, [doc.view]);

  const print = (name?: string) => {
    settle(target.current);
    ask(name);
  };

  /** Scrolls a place in the text to so far down the screen. */
  const bring = (pos: number, share: number) => {
    const { top, height } = stage.current!.getBoundingClientRect();
    stage.current!.scrollTop += editor!.view.coordsAtPos(pos).top - top - height * share;
  };
  /** From whole sheets to the words, with the cursor where you tapped. Phones only show their keyboard if all of this is part of the tap. */
  const comeClose = (tap?: MouseEvent) => {
    if (!editor) return;
    const title = titleBox(editor)!;
    const named = !!tap && tap.clientY < title.getBoundingClientRect().bottom;
    const pos = tap ? placeAt(editor, tap.clientX, tap.clientY) : inSight(editor);
    flushSync(() => setClose(true));
    if (named) {
      title.blur();
      return title.focus();
    }
    editor.view.dispatch(editor.state.tr.setSelection(Selection.near(editor.state.doc.resolve(pos))));
    editor.commands.focus(null, { scrollIntoView: false });
    // High enough to stay above the keyboard.
    bring(pos, 0.3);
  };
  const stepBack = () => {
    if (!editor) return;
    const pos = inSight(editor);
    (document.activeElement as HTMLElement | null)?.blur();
    flushSync(() => setClose(false));
    // By then pages.ts has laid out the sheets.
    requestAnimationFrame(() => bring(pos, 0.5));
  };

  const comments = doc.binned ? [] : openOnes(doc.comments);
  // One thing at a time beside the text: the details, the card about the margins, the comments, what came along from a file, or the outline.
  const talking = !phone && !doc.binned && !outline && !about && ((talk ?? comments.length > 0) || !!draft);
  const twin = useLibrary((l) => twinOf(doc, l.docs));
  const slip = slips.use()[doc.id];
  const slipped = !!slip && !phone && !doc.binned && !writing && !talking && !about;
  const beside = writing || talking || slipped;
  const listed = outline && !phone && !writing && !slipped && !about;
  const showTalk = (on: boolean) => {
    setTalk(on);
    if (!on) return;
    setOutline(false);
    setAbout(false);
  };
  /** True when the window has no room for cards beside the text. */
  const narrow = () => phone || stage.current!.parentElement!.offsetWidth <= 1000;
  const comment = () => {
    const id = editor && startComment(editor);
    if (!id) return toast('Select some words in the text first, then comment on them.');
    setDraft(id);
    setTab('open');
    if (narrow()) setReading(id);
    else showTalk(true);
  };
  const showWords = (id: string) => {
    setReading(null);
    setActive(id);
    const words = editor?.view.dom.querySelector(`[data-comment="${id}"]`);
    if (words) jumpTo(words, 'center');
  };
  const drop = () => {
    if (editor && draft) dropComment(editor, draft);
    setDraft(null);
    setReading(null);
  };

  const click = (e: MouseEvent) => {
    if (!editor) return;
    const on = e.target as HTMLElement;
    const code = on.closest<HTMLElement>('[data-code]');
    if (code) return pressCode(editor, code);
    const id = lit && on.closest<HTMLElement>(lit)?.dataset.comment;
    if (id) {
      setActive(id);
      setTab('open');
      if (narrow()) setReading(id);
      else showTalk(true);
      return;
    }
    if (!on.closest('.note')) setActive(null);
    // A click under the last line continues writing there.
    const text = editor.view.dom.getBoundingClientRect();
    if (e.clientY < text.bottom || on.closest('button, a, .notes, .below, .ProseMirror') || !editor.isEditable) return;
    const { doc: words } = editor.state;
    const last = words.lastChild!;
    if (last.type.name === 'paragraph' && !last.content.size) editor.commands.focus('end');
    else editor.chain().insertContentAt(words.content.size, { type: 'paragraph' }).focus('end').run();
  };
  /** Files and documents you let go beside the text or under it land in it too. The text shows the place as if you were right above it. */
  const land = (e: DragEvent) => {
    if (!editor?.isEditable || e.defaultPrevented || !e.dataTransfer.types.some((kind) => kind === 'Files' || kind === 'text/uri-list')) return;
    e.preventDefault();
    const text = editor.view.dom;
    const { left, right, top, bottom } = text.getBoundingClientRect();
    const end = editor.view.coordsAtPos(Selection.atEnd(editor.state.doc).to);
    const [clientX, clientY] =
      e.clientY > bottom ? [end.left, end.top + 1] : [Math.max(left + 1, Math.min(e.clientX, right - 1)), Math.max(top + 1, Math.min(e.clientY, bottom - 1))];
    text.dispatchEvent(new window.DragEvent(e.type, { dataTransfer: e.dataTransfer, clientX, clientY, cancelable: true }));
  };

  const more: MenuItem[] = [
    ...(phone && !doc.binned
      ? [
          {
            text: comments.length ? `Comments (${comments.length})` : 'Comments',
            icon: 'message-square' as const,
            pick: () => setReading('all'),
          },
        ]
      : []),
    ...(phone ? [{ text: 'Outline', icon: 'table-of-contents' as const, pick: () => setDialog('outline') }] : []),
    { text: 'Version history', icon: 'history', pick: () => (location.hash = to.versions(doc.id)) },
    { text: 'Download', icon: 'download', pick: takeAway },
    { text: 'Print or save as PDF', icon: 'printer', pick: () => print() },
    'line',
    ...(phone && plainDoc
      ? [{ text: doc.star ? 'Remove the star' : 'Star', icon: 'star' as const, pick: () => save(doc.id, { star: !doc.star }) }]
      : []),
    ...(doc.binned
      ? []
      : [
          doc.template
            ? { text: 'Rename', icon: 'pencil' as const, pick: () => onTemplate(doc) }
            : { text: 'Move to a folder', icon: 'folder-input' as const, pick: () => onMove(doc) },
          { text: doc.template ? 'Make a copy' : 'Duplicate', icon: 'copy' as const, pick: () => onDuplicate(doc) },
          ...(doc.template ? [] : [{ text: 'Save as a template', icon: 'layout-template' as const, pick: () => onTemplate(doc) }]),
        ]),
    ...(broken ? [] : [{ text: 'Show as Markdown', icon: 'code-xml' as const, pick: () => setDialog('markdown') }]),
    {
      text: 'Document details',
      icon: 'info',
      pick: () => {
        setMargins(null);
        setAbout(!about);
      },
    },
    ...(doc.binned ? [] : ['line' as const, { text: 'Move to Recycle Bin', icon: 'trash-2' as const, red: true, pick: () => onBin(doc) }]),
  ];

  const state = <Saved doc={doc} phone={phone} onDownload={takeAway} />;
  const views = (
    <Segmented
      label="Document view"
      value={doc.view}
      onPick={(view) => save(target.current, { view })}
      options={[
        { value: 'canvas', text: 'Canvas', icon: 'scroll-text' },
        { value: 'pages', text: 'Pages', icon: 'files' },
      ]}
    />
  );
  const cover = !doc.binned && (
    <motion.span
      layoutId={`mat-${doc.id}`}
      className={`cover graph ${phone && !flipped ? '' : 'soft'}`}
      aria-hidden="true"
      style={{ borderRadius: 0 }}
      transition={spring}
    />
  );
  const details = {
    doc,
    phone,
    facts: <Facts facts={doc.facts} change={(to) => save(target.current, { facts: to(library().docs.get(target.current)?.facts ?? []) })} />,
    onSay: (words: string) => save(target.current, { about: words }),
    onClose: () => setAbout(false),
  };
  const choice = (
    <>
      <button type="button" className="btn outline red" onClick={() => onErase(doc)}>
        Delete for good
      </button>
      <button type="button" className="btn primary" onClick={() => onPutBack(doc)}>
        <Icon name="rotate-ccw" />
        Put it back
      </button>
    </>
  );
  const pages = 1 + ((editor && startsOf(editor.state)?.length) || 0);
  const lit = comments.map((c) => `[data-comment="${c.id}"]`).join();
  const now = draft ?? doc.comments.find((c) => c.id === active)?.id;

  return (
    <div
      className={`edit ${doc.view} c-${hue} ${beside ? 'beside' : ''} ${listed ? 'listed' : ''} ${whole ? 'fit' : phone ? 'ph' : ''} ${doc.binned ? 'inbin' : ''}`}
    >
      {phone ? (
        <div className="ph">
          <header className="ph-bar">
            {upClose ? (
              <button type="button" className="btn word" onClick={stepBack}>
                Done
              </button>
            ) : (
              <button type="button" className="btn icon" aria-label="Back" onClick={onBack}>
                <Icon name="chevron-left" size={24} />
              </button>
            )}
            <div className="t1">
              <b className="cut" dir="auto">
                {nameOf(doc)}
              </b>
              {!doc.binned && state}
            </div>
            {upClose ? (
              <button type="button" className="btn icon" aria-label="Page tools" onClick={() => setDialog('tools')}>
                <Icon name="files" size={20} />
              </button>
            ) : (
              plainDoc && (
                <button type="button" className="btn icon" aria-label="Share" onClick={() => onShare(doc)}>
                  <Icon name="user-plus" size={20} />
                </button>
              )
            )}
            <Menu label="More for this document" className="btn icon" items={more}>
              <Icon name="ellipsis" size={20} />
            </Menu>
          </header>
          {!doc.binned && !upClose && <div className="ph-seg">{views}</div>}
        </div>
      ) : (
        <header className="bar">
          <div>
            {toggle}
            <nav className="crumb" aria-label="Location">
              {doc.binned ? (
                <a href={to.bin}>
                  <span className="ft c-grey solid">
                    <Icon name="trash-2" />
                  </span>
                  Recycle Bin
                </a>
              ) : doc.template ? (
                <a href={to.templates}>
                  <span className="ft c-yellow solid">
                    <Icon name="layout-template" />
                  </span>
                  Templates
                </a>
              ) : folder ? (
                <a href={to.folder(folder.id)}>
                  <FolderMark hue={folder.hue} solid />
                  <span className="cut" dir="auto">
                    {folder.name}
                  </span>
                </a>
              ) : (
                !path.length && (
                  <button type="button" onClick={() => onMove(doc)}>
                    Choose a folder
                  </button>
                )
              )}
              {!doc.binned &&
                path.map((d, i) => (
                  <Fragment key={d.id}>
                    {(folder || i > 0) && <Icon name="chevron-right" size={14} />}
                    <a href={to.doc(d.id)}>
                      <span className="cut" dir="auto" lang={langOf(nameOf(d))}>
                        {nameOf(d)}
                      </span>
                    </a>
                  </Fragment>
                ))}
              <Icon name="chevron-right" size={14} />
              <b className="cut" dir="auto" lang={langOf(nameOf(doc))}>
                {nameOf(doc)}
              </b>
            </nav>
            {plainDoc && (
              <button
                type="button"
                className="btn ghost sm icon star"
                aria-label="Star this document"
                title="Star"
                aria-pressed={doc.star}
                onClick={() => save(doc.id, { star: !doc.star })}
              >
                <motion.span
                  key={String(doc.star)}
                  className="spin"
                  initial={doc.star ? { scale: 0.4, rotate: -50 } : false}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={bouncy}
                >
                  <Icon name="star" />
                </motion.span>
              </button>
            )}
            {!doc.binned && state}
          </div>
          {views}
          <div>
            <button
              type="button"
              className="btn ghost icon"
              aria-label="Outline"
              title="Outline"
              aria-pressed={listed}
              onClick={() => {
                if (narrow()) return setDialog('outline');
                shutSlip(doc.id);
                setAbout(false);
                setOutline(!listed);
              }}
            >
              <Icon name="table-of-contents" />
            </button>
            {!doc.binned && (
              <button
                type="button"
                className="btn ghost"
                aria-label={`Comments, ${comments.length} open`}
                title="Comments"
                aria-pressed={talking}
                onClick={() => (narrow() ? setReading('all') : showTalk(!talking))}
              >
                <Icon name="message-square" />
                {comments.length > 0 && <span className="num">{comments.length}</span>}
              </button>
            )}
            {plainDoc && (
              <button type="button" className="btn primary" onClick={() => onShare(doc)}>
                Share
              </button>
            )}
            <Menu label="More for this document" items={more}>
              <Icon name="ellipsis" />
            </Menu>
          </div>
        </header>
      )}
      {paged &&
        !phone &&
        !fixed &&
        (editor ? (
          <Toolbar
            editor={editor}
            onComment={comment}
            onPrint={() => print()}
            onSetup={() => setDialog('paper')}
            writing={writing}
            onHeads={() => {
              setAbout(false);
              setMargins(writing ? null : pageInView(stage.current!));
            }}
          />
        ) : (
          <div className="tools" />
        ))}
      {doc.binned && (
        <section className="binbar band graph place c-grey">
          <span className="crest">
            <Icon name="trash-2" size={phone ? 20 : 24} />
          </span>
          <div className="grow">
            <b className="h">{count(daysLeft(doc.binned), 'day')} left in the Recycle Bin</b>
            <p>You can read it. To change it, put it back{!phone && folder ? ` in ${folder.name}` : ''}.</p>
          </div>
          {!phone && <div className="row">{choice}</div>}
        </section>
      )}
      {doc.template && !doc.binned && (
        <div className="tplbar c-yellow">
          <Icon name="layout-template" />
          <span className="grow">This is a template. Documents made from it stay the same.</span>
          <a className="btn outline sm" href={to.templates}>
            Done
          </a>
        </div>
      )}
      {twin && !doc.binned && (
        <p className="strip">
          <Icon name="columns-2" />
          <span className="grow">Two tabs changed this at the same moment, so Zuno kept two versions.</span>
          <a className="btn outline sm" href={to.compare(doc.twin ? doc.id : twin.id)}>
            Compare them
          </a>
        </p>
      )}
      {broken && (
        <p className="strip">
          <Icon name="triangle-alert" />
          <span className="grow">
            This version of Zuno can’t read everything in this document. Nothing has been changed, and editing is off so nothing gets lost.
          </span>
        </p>
      )}
      <div className="room">
        {paged && cover}
        <motion.main
          ref={stage}
          layoutScroll
          className="stage"
          onClick={click}
          onDragOver={land}
          onDrop={land}
          onClickCapture={(e) => {
            // A tap on a whole sheet comes close, whatever is under it. A press on the keyboard still works as always.
            if (!whole || !e.detail || !(e.target as Element).closest('.col')) return;
            e.preventDefault();
            e.stopPropagation();
            comeClose(e);
          }}
        >
          {!paged && cover}
          <div className="desk" style={sheets ? ({ zoom, '--zoom': zoom, ...edges(sheet) } as CSSProperties) : undefined}>
            {paged && !phone && <Ruler paper={paper} sheet={sheet} onTry={setTrial} onDone={setPaper} />}
            {/* Beside the paper and not on it: a page shows only what gets printed. */}
            {paged && <Details doc={doc} />}
            <motion.div
              ref={column}
              className="col"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...quick, duration: 0.24 }}
            >
              {sheets && (
                <Papers
                  heights={heights.length ? heights : [sheet.height]}
                  heads={heads}
                  writing={writing ? { page: margins, onChange: setHeads, onDone: () => setMargins(null) } : undefined}
                />
              )}
              {trial && <Edge {...trial} />}
              <article className="sheet" aria-label={nameOf(doc)} inert={writing}>
                {!paged && !doc.binned && (
                  <motion.span
                    className="crest"
                    aria-hidden="true"
                    initial={{ rotate: -50, scale: 0.4 }}
                    animate={{ rotate: -8, scale: 1 }}
                    transition={bouncy}
                  >
                    <Icon name={doc.template ? 'layout-template' : folder ? 'folder-open' : 'file-text'} size={28} />
                  </motion.span>
                )}
                <Title doc={doc} editor={editor} still={whole} onChange={(title) => edit(target.current, { title })} />
                {!paged && <Details doc={doc} />}
                <style>{`${lit || 'x'}{--lit:var(--mark);--line:var(--mark-line)}${now ? `[data-comment="${now}"]{--lit:var(--mark-on);color:var(--foreground)}` : ''}`}</style>
                {editor && (
                  <div
                    className="words"
                    onFocus={() => setNear(true)}
                    onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setNear(false)}
                  >
                    <EditorContent editor={editor} />
                    {!phone && !fixed && <Handle editor={editor} />}
                    {!phone && !paged && !fixed && <Bubble editor={editor} near={near} onComment={comment} />}
                    {!phone && <PictureTools editor={editor} near={near} phone={false} />}
                    {!phone && <FileTools editor={editor} near={near} phone={false} />}
                    <TableTools editor={editor} near={near} phone={phone} />
                  </div>
                )}
              </article>
              {!paged && !doc.template && <Below doc={doc} hue={hue} Preview={Preview} />}
              <AnimatePresence>{slipped && <Receipt key="slip" id={doc.id} slip={slip} />}</AnimatePresence>
              {talking && !writing && editor && (
                <Notes
                  docId={target.current}
                  editor={editor}
                  comments={doc.comments}
                  tab={tab}
                  onTab={setTab}
                  onShow={showWords}
                  draft={draft}
                  active={active}
                  onActive={setActive}
                  onDone={() => setDraft(null)}
                  onDrop={drop}
                />
              )}
            </motion.div>
          </div>
        </motion.main>
        {writing && <HeadsCard heads={heads} onChange={setHeads} onDone={() => setMargins(null)} />}
        <AnimatePresence>
          {listed && editor && (
            <OutlineCard editor={editor} title={nameOf(doc)} onClose={() => setOutline(false)} />
          )}
        </AnimatePresence>
        {about && !phone && <AboutSide {...details} />}
      </div>
      {paged && !phone && <PageBar stage={stage} many={heights.length} zoom={zoom} onZoom={setZoom} />}
      {doc.binned && phone && <div className="duo">{choice}</div>}
      {whole && (
        <div className="dock wide" role="toolbar" aria-label="Pages">
          <PageInView stage={stage} many={heights.length} zoom={zoom} />
          <button type="button" className="btn" onClick={() => setDialog('tools')}>
            <Icon name="files" />
            Page tools
          </button>
          <button type="button" className="btn primary" onClick={() => comeClose()}>
            <Icon name={broken ? 'eye' : 'pencil'} />
            {broken ? 'Read' : 'Write'}
          </button>
        </div>
      )}
      {(phone ? !whole : touch && !paged) && editor && !fixed && <Dock editor={editor} phone={phone} paged={paged} onComment={comment} />}
      {editor && <LanguageBox editor={editor} phone={phone} />}
      {editor && <FormulaBox editor={editor} phone={phone} />}
      {editor && phone && !whole && <PictureTools editor={editor} near phone />}
      {editor && phone && !whole && <FileTools editor={editor} near phone />}
      {editor && phone && !whole && <TableTray editor={editor} />}
      {phone && <SlipTray id={doc.id} slip={slip} near={near} />}
      {editor && <Cropping editor={editor} phone={phone} />}
      {editor && <Describe editor={editor} phone={phone} />}
      <Picker />
      <Modal
        open={!!reading}
        onClose={() => (reading === draft ? drop() : setReading(null))}
        label="Comments"
        className="dlg talk"
        sheet={phone}
      >
        {reading === draft && draft ? (
          <Draft
            docId={target.current}
            id={draft}
            onDrop={drop}
            onDone={() => {
              setDraft(null);
              setReading(null);
            }}
          />
        ) : reading === 'all' ? (
          editor && (
            <Talk docId={target.current} editor={editor} comments={doc.comments} tab={tab} onTab={setTab} onShow={showWords} />
          )
        ) : (
          comments
            .filter((c) => c.id === reading)
            .map((c) => (
              <section key={c.id} className={`note c-${people[c.by].hue}`} aria-label={`Comment by ${people[c.by].name}`}>
                <Thread docId={target.current} comment={c} onDone={() => setReading(null)} />
              </section>
            ))
        )}
      </Modal>
      <Modal open={dialog === 'outline'} onClose={() => setDialog(null)} label="Outline" className="dlg" sheet={phone}>
        <h2>Outline</h2>
        {editor && <Outline editor={editor} title={nameOf(doc)} onPick={() => setDialog(null)} />}
      </Modal>
      {editor && (
        <MarkdownDialog
          doc={doc}
          editor={editor}
          open={dialog === 'markdown'}
          onClose={() => setDialog(null)}
          phone={phone}
          onTitle={(title) => edit(target.current, { title })}
        />
      )}
      <DownloadDialog doc={doc} open={dialog === 'download'} onClose={() => setDialog(null)} phone={phone} onPrint={print} />
      <Modal open={about && phone} onClose={() => setAbout(false)} label="Document details" className="about-d" sheet>
        <About {...details} />
      </Modal>
      <Printer doc={doc} hue={hue} prints={prints.times} name={prints.name} onPrint={() => print()} />
      <PageSetup doc={doc} open={dialog === 'paper'} onClose={() => setDialog(null)} phone={phone} onUse={setPaper} />
      <Modal open={dialog === 'tools'} onClose={() => setDialog(null)} label="Page tools" className="dlg page-p" sheet>
        {editor && (
          <PageTools
            paper={paper}
            heads={heads}
            pages={pages}
            onSetup={() => setDialog('paper')}
            onHeads={() => setDialog('heads')}
            onBreak={
              upClose && !broken
                ? () => {
                    flushSync(() => setDialog(null));
                    breakPage(editor);
                  }
                : undefined
            }
            onPrint={() => {
              setDialog(null);
              print();
            }}
          />
        )}
      </Modal>
      <Modal open={dialog === 'heads'} onClose={() => setDialog(null)} label="Header and footer" className="dlg page-p" sheet>
        <HeadsSheet heads={heads} pages={pages} onChange={setHeads} onDone={() => setDialog(null)} />
      </Modal>
    </div>
  );
}

/** The page in the middle of the screen. */
const pageInView = (stage: HTMLElement) => {
  const line = stage.getBoundingClientRect().top + stage.clientHeight / 2;
  return Math.max(1, [...stage.querySelectorAll('.paper')].filter((paper) => paper.getBoundingClientRect().top < line).length);
};

type InViewProps = { stage: React.RefObject<HTMLElement | null>; many: number; zoom: number };
function PageInView({ stage, many, zoom }: InViewProps) {
  const [page, setPage] = useState(1);
  useEffect(() => {
    const el = stage.current!;
    const look = () => setPage(pageInView(el));
    look();
    el.addEventListener('scroll', look, { passive: true });
    return () => el.removeEventListener('scroll', look);
  }, [stage, many, zoom]);
  return (
    <span className="num">
      Page {page} of {Math.max(1, many)}
    </span>
  );
}

function PageBar({ onZoom, ...view }: InViewProps & { onZoom: (zoom: number) => void }) {
  const { zoom } = view;
  const by = (step: number) => onZoom(Math.min(2, Math.max(0.5, Math.round((zoom + step) * 10) / 10)));
  return (
    <div className="pgs">
      <PageInView {...view} />
      <span className="vsep" />
      <Tool icon="minus" label="Zoom out" off={zoom <= 0.5} onClick={() => by(-0.1)} />
      <span className="num pct">{Math.round(zoom * 100)}%</span>
      <Tool icon="plus" label="Zoom in" off={zoom >= 2} onClick={() => by(0.1)} />
    </div>
  );
}
