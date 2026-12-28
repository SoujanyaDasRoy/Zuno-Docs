import type { Editor } from '@tiptap/core';
import { Fragment } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';

/** Moving the list item with the cursor a step in or out, whatever kind of list it is in. */

/** How deep the items around the cursor are, the innermost first. */
const itemsAt = ({ state }: Editor) => {
  const { $from } = state.selection;
  return Array.from({ length: $from.depth }, (_, i) => $from.depth - i).filter((d) => /^(list|task)Item$/.test($from.node(d).type.name));
};

export function canNest(editor: Editor, way: 'in' | 'out') {
  const items = itemsAt(editor);
  if (way === 'out') return items.length > 1;
  return !!items.length && editor.can().sinkListItem(editor.state.selection.$from.node(items[0]).type.name);
}

export function nest(editor: Editor, way: 'in' | 'out') {
  const { $from } = editor.state.selection;
  const [inner, outer] = itemsAt(editor);
  const { type } = $from.node(inner);
  if (way === 'in') editor.chain().focus().sinkListItem(type.name).run();
  else if (type === $from.node(outer).type) editor.chain().focus().liftListItem(type.name).run();
  else change(editor, inner, outer);
}

/** Out of a list and into one of another kind, such as from bullets to a checklist. Whatever stood below the item goes along. */
function change(editor: Editor, inner: number, outer: number) {
  const { tr, selection } = editor.state;
  const { $from } = selection;
  const [item, list, parent] = [$from.node(inner), $from.node(inner - 1), $from.node(outer)];
  const [index, place] = [$from.index(inner - 1), $from.index(outer)];
  const some = (from: number, to: number) => {
    const items = list.children.slice(from, to);
    return items.length ? [list.copy(Fragment.from(items))] : [];
  };
  const above = parent.copy(Fragment.from([...parent.children.slice(0, place), ...some(0, index)]));
  const moved = parent.type.create(null, [...item.children, ...some(index + 1, list.childCount), ...parent.children.slice(place + 1)]);
  const start = $from.before(outer);
  tr.replaceWith(start, start + parent.nodeSize, [above, moved]);
  const cursor = start + above.nodeSize + 1 + $from.pos - $from.start(inner);
  editor.view.dispatch(tr.setSelection(TextSelection.create(tr.doc, cursor)).scrollIntoView());
  editor.commands.focus();
}
