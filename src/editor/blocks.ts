import type { ChainedCommands, Editor } from '@tiptap/core';
import { Fragment, Slice } from '@tiptap/pm/model';
import { NodeSelection, Selection, type EditorState } from '@tiptap/pm/state';
import { dropPoint } from '@tiptap/pm/transform';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Asset } from '../library/files.ts';
import { createDoc, library } from '../library/library.ts';
import { docIn, to } from '../library/links.ts';
import { keepFiles, pieceFor } from '../library/pictures.ts';
import { choose } from '../ui/choose.ts';
import type { IconName } from '../ui/Icon.tsx';
import { picking as fromAssets } from '../ui/picks.ts';
import { shared } from '../ui/shared.ts';
import { toast } from '../ui/Toast.tsx';
import { after } from './lines.ts';
import { addFormula } from './FormulaBox.tsx';
import { breakPage } from './pages.ts';

export type BlockKind = {
  name: string;
  about: string;
  icon: IconName;
  group: 'Write' | 'Add';
  /** What to type to get one without the menu. */
  keys?: string;
  /** Other words people may look for. */
  words?: string;
  /** Turns the current block into this kind. */
  turn?: (chain: ChainedCommands) => ChainedCommands;
  on?: (editor: Editor) => boolean;
  /** For things that are added rather than turned into. */
  add?: (editor: Editor) => void;
};

const adding = (e: Editor) => e.chain().focus().command(after);
export const addTable = (e: Editor) => adding(e).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();

const inList = (e: Editor) => e.isActive('listItem') || e.isActive('taskItem') || e.isActive('blockquote');

export const kinds: BlockKind[] = [
  {
    name: 'Text',
    about: 'Plain writing',
    icon: 'type',
    group: 'Write',
    words: 'paragraph body',
    turn: (c) => c.setParagraph().resetAttributes('paragraph', 'lead'),
    on: (e) => e.isActive('paragraph', { lead: false }) && !inList(e),
  },
  {
    name: 'Introduction',
    about: 'A larger opening paragraph',
    icon: 'a-large-small',
    group: 'Write',
    words: 'lead intro subtitle',
    turn: (c) => c.setParagraph().updateAttributes('paragraph', { lead: true }),
    on: (e) => e.isActive('paragraph', { lead: true }),
  },
  {
    name: 'Heading',
    about: 'Starts a new section',
    icon: 'heading',
    group: 'Write',
    keys: '#',
    words: 'title h2',
    turn: (c) => c.setHeading({ level: 2 }),
    on: (e) => e.isActive('heading', { level: 2 }),
  },
  {
    name: 'Small heading',
    about: 'Splits up a section',
    icon: 'heading-2',
    group: 'Write',
    keys: '###',
    words: 'subheading h3',
    turn: (c) => c.setHeading({ level: 3 }),
    on: (e) => e.isActive('heading', { level: 3 }),
  },
  {
    name: 'Checklist',
    about: 'Things to tick off',
    icon: 'list-todo',
    group: 'Write',
    keys: '[ ]',
    words: 'todo task',
    turn: (c) => c.toggleTaskList(),
    on: (e) => e.isActive('taskList'),
  },
  {
    name: 'Bulleted list',
    about: 'Points in any order',
    icon: 'list',
    group: 'Write',
    keys: '-',
    words: 'unordered',
    turn: (c) => c.toggleBulletList(),
    on: (e) => e.isActive('bulletList'),
  },
  {
    name: 'Numbered list',
    about: 'Steps in order',
    icon: 'list-ordered',
    group: 'Write',
    keys: '1.',
    words: 'ordered',
    turn: (c) => c.toggleOrderedList(),
    on: (e) => e.isActive('orderedList'),
  },
  {
    name: 'Quote',
    about: 'Someone else’s words',
    icon: 'quote',
    group: 'Write',
    keys: '>',
    words: 'blockquote said',
    turn: (c) => c.setBlockquote(),
    on: (e) => e.isActive('blockquote'),
  },
  {
    name: 'Code',
    about: 'Keeps spacing as typed',
    icon: 'code-xml',
    group: 'Write',
    keys: '```',
    words: 'snippet monospace',
    turn: (c) => c.setCodeBlock(),
    on: (e) => e.isActive('codeBlock'),
  },
  {
    name: 'Table',
    about: 'Rows and columns',
    icon: 'table-2',
    group: 'Add',
    words: 'grid',
    add: addTable,
  },
  {
    name: 'Picture or file',
    about: 'From this device',
    icon: 'image',
    group: 'Add',
    words: 'image photo video film sound recording pdf attachment upload',
    add: (e) => pickFiles(e),
  },
  {
    name: 'From Assets',
    about: 'Something you added before',
    icon: 'images',
    group: 'Add',
    words: 'library picture image photo video sound file',
    add: (e) => fromAssets.set((ids) => void place(e, ids.flatMap((id) => library().files.get(id) ?? []))),
  },
  {
    name: 'Page inside',
    about: 'A new document inside this one',
    icon: 'file-plus',
    group: 'Add',
    words: 'subpage child new document',
    // The link to it stays here, and you go on writing in there.
    add: (e) => {
      const { id } = createDoc({ parent: here()?.id });
      adding(e).insertContent({ type: 'docLink', attrs: { id } }).run();
      location.hash = to.doc(id);
    },
  },
  {
    name: 'Link to a document',
    about: 'Shows its title, always up to date',
    icon: 'file-text',
    group: 'Add',
    keys: '@',
    words: 'page mention',
    add: (e) => adding(e).insertContent('@').run(),
  },
  {
    name: 'Line',
    about: 'Divides two parts',
    icon: 'minus',
    group: 'Add',
    keys: '---',
    words: 'divider rule separator',
    add: (e) => adding(e).setHorizontalRule().run(),
  },
  {
    name: 'Equation',
    about: 'A formula, on its own or in the text',
    icon: 'square-sigma',
    group: 'Add',
    keys: '$$',
    words: 'math latex formula',
    add: addFormula,
  },
  {
    name: 'Table of contents',
    about: 'Made from your headings',
    icon: 'table-of-contents',
    group: 'Add',
    words: 'toc index headings chapters',
    add: (e) => adding(e).insertContent({ type: 'contents' }).run(),
  },
  {
    name: 'Page break',
    about: 'The next part starts on a new page',
    icon: 'separator-horizontal',
    group: 'Add',
    words: 'new sheet',
    add: breakPage,
  },
];

/** The document you are writing in. */
const here = () => library().docs.get(docIn(location.hash) ?? '');
/** What you can add to it. A template has no pages inside, because a copy of it wouldn't get them. */
export const kindsHere = () => kinds.filter((k) => k.name !== 'Page inside' || !here()?.template);

export const put = (editor: Editor, kind: BlockKind) => (kind.add ? kind.add(editor) : kind.turn!(editor.chain().focus()).run());
export const kindAt = (editor: Editor) => kinds.find((k) => k.on?.(editor)) ?? kinds[0];

// ---------- pictures and files ----------

/** Puts files from Assets where the cursor is, or at a given place. */
async function place(editor: Editor, files: Asset[], at?: number) {
  const pieces = await Promise.all(files.map(pieceFor));
  if (editor.isDestroyed || !pieces.length) return;
  if (at === undefined) adding(editor).insertContent(pieces).run();
  else {
    // Between two blocks, not in the middle of a word.
    const { doc, schema } = editor.state;
    const all = new Slice(Fragment.from(pieces.map((piece) => schema.nodeFromJSON(piece))), 0, 0);
    const spot = dropPoint(doc, Math.min(at, doc.content.size), all);
    editor.chain().focus().insertContentAt(spot ?? at, pieces).run();
  }
  // The cursor is in the caption of a picture now. A card has no words, so there it goes on to the next line.
  const { tr, selection, schema } = editor.state;
  if (!(selection instanceof NodeSelection)) return;
  const next = selection.$to.nodeAfter;
  if (!next || next.isAtom) tr.insert(selection.to, schema.nodes.paragraph.create());
  editor.view.dispatch(tr.setSelection(Selection.near(tr.doc.resolve(selection.to), 1)).scrollIntoView());
}

/** Keeps files in Assets and puts them in the text. */
export async function addFiles(editor: Editor, files: File[], at?: number) {
  const { kept, problem } = await keepFiles(files);
  if (problem) toast(problem);
  await place(editor, kept, at);
}
export const pickFiles = (editor: Editor) => choose((files) => void addFiles(editor, files));

/** Puts another file in the place of this one. The old one stays in Assets. A picture keeps its width, its side and what you wrote about it. */
export function replaceFile(editor: Editor, pos: number) {
  const old = editor.state.doc.nodeAt(pos);
  if (!old) return;
  const picture = old.type.name === 'figure';
  choose(
    async (files) => {
      const [file] = files;
      if (picture && (await pieceFor({ id: '', name: file.name, file, added: 0 })).type !== 'figure')
        return toast('Zuno can’t show that file as a picture or a video. The old one is still here.');
      const { kept, problem } = await keepFiles([file]);
      if (problem) return toast(problem);
      const piece = await pieceFor(kept[0]);
      // Another tab may have changed the document in the meantime.
      if (editor.isDestroyed || editor.state.doc.nodeAt(pos)?.attrs.src !== old.attrs.src) return;
      if (picture) return change(editor, pos, { src: piece.attrs!.src, crop: null });
      const { tr, schema } = editor.state;
      tr.replaceWith(pos, pos + old.nodeSize, schema.nodeFromJSON(piece));
      editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)));
    },
    { accept: picture ? 'image/*,video/*' : '', one: true },
  );
}

// ---------- whole blocks ----------

/** Changes something about a block, in one step to undo. */
export function change(editor: Editor, pos: number, attrs: Record<string, unknown>) {
  const { tr } = editor.state;
  for (const [name, value] of Object.entries(attrs)) tr.setNodeAttribute(pos, name, value);
  editor.view.dispatch(tr);
}

/** Where the top-level block around the cursor starts. */
export const blockAt = ({ state }: { state: EditorState }) => {
  const { $from, from } = state.selection;
  return $from.depth ? $from.before(1) : from;
};

/** Whether a phone's panel for a whole block is open. While it is, a tap picks a block, and a line around it shows which. */
export const picking = shared(false);
export function ringed(state: EditorState) {
  const pos = blockAt({ state });
  const node = picking.get() ? state.doc.nodeAt(pos) : null;
  return node && DecorationSet.create(state.doc, [Decoration.node(pos, pos + node.nodeSize, { class: 'ringed' })]);
}

export function moveBlock(editor: Editor, pos: number, way: 1 | -1) {
  const { doc, tr, selection } = editor.state;
  const node = doc.nodeAt(pos);
  const index = doc.resolve(pos).index(0);
  const other = doc.maybeChild(index + way);
  if (!node || !other) return false;
  const target = way < 0 ? pos - other.nodeSize : pos + other.nodeSize;
  tr.delete(pos, pos + node.nodeSize).insert(target, node);
  // Keep the cursor on the same letter.
  const shift = target - pos;
  const inside = selection.from >= pos && selection.to <= pos + node.nodeSize;
  if (inside && !(selection instanceof NodeSelection)) editor.view.dispatch(tr.scrollIntoView());
  else editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, target)).scrollIntoView());
  if (inside && !(selection instanceof NodeSelection))
    editor.commands.setTextSelection({ from: selection.from + shift, to: selection.to + shift });
  return true;
}

export function copyBlock(editor: Editor, pos: number) {
  const { doc, tr, schema } = editor.state;
  const node = doc.nodeAt(pos)!;
  const end = pos + node.nodeSize;
  // The copy says the same, but nobody has commented on it.
  editor.view.dispatch(tr.insert(end, node).removeMark(end, end + node.nodeSize, schema.marks.comment));
}

export const removeBlock = (editor: Editor, pos: number) =>
  editor.view.dispatch(editor.state.tr.delete(pos, pos + editor.state.doc.nodeAt(pos)!.nodeSize));

/** Turns a whole block into another kind, whatever it was before. */
export function turnBlock(editor: Editor, pos: number, kind: BlockKind) {
  const { doc } = editor.state;
  const first = Selection.findFrom(doc.resolve(pos), 1, true);
  const last = Selection.findFrom(doc.resolve(pos + doc.nodeAt(pos)!.nodeSize), -1, true);
  if (!first || !last) return;
  kind.turn!(editor.chain().focus().setTextSelection({ from: first.from, to: last.to }).clearNodes()).run();
  editor.commands.setTextSelection(editor.state.selection.to);
}

/** Adds a new block under the one with the cursor, or uses that one if it is still empty. */
export function addBelow(editor: Editor, kind: BlockKind) {
  const pos = blockAt(editor);
  const node = editor.state.doc.nodeAt(pos);
  if (node && (node.type.name !== 'paragraph' || node.content.size)) {
    const at = pos + node.nodeSize;
    editor
      .chain()
      .insertContentAt(at, { type: 'paragraph' })
      .setTextSelection(at + 1)
      .run();
  }
  put(editor, kind);
}
