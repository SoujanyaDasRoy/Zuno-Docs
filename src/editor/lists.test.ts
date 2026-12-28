import { Editor } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { canNest, nest } from './lists.ts';
import { schema } from './schema.ts';

/** Moves the item that holds `word`, and says what the document looks like after it. */
function move(markdown: string, word: string, way: 'in' | 'out') {
  const editor = new Editor({ element: null, extensions: schema, content: fromMarkdown(markdown).body });
  editor.state.doc.descendants((node, pos) => void (node.text === word && editor.commands.setTextSelection(pos + 1)));
  const can = canNest(editor, way);
  if (can) nest(editor, way);
  const { $from } = editor.state.selection;
  assert.equal($from.parent.textContent, word, 'the cursor stays in the item');
  const body = editor.getJSON();
  const text = toMarkdown({ title: 'T', body } as never).replace('# T\n\n', '').trim();
  return can ? text : 'no';
}

test('an item goes in under the one above it, and out again', () => {
  assert.equal(move('- a\n- b\n- c', 'b', 'in'), '- a\n  - b\n- c');
  assert.equal(move('- a\n  - b\n- c', 'b', 'out'), '- a\n- b\n- c');
  assert.equal(move('- [ ] a\n- [x] b', 'b', 'in'), '- [ ] a\n  - [x] b');
});

test('the first item has nothing to go under, and an outer item is out already', () => {
  assert.equal(move('- a\n- b', 'a', 'in'), 'no');
  assert.equal(move('- a\n- b', 'b', 'out'), 'no');
  assert.equal(move('plain', 'plain', 'in'), 'no');
});

test('an item takes on the kind of the list it comes out into', () => {
  assert.equal(move('- [ ] a\n  - b\n  - c\n  - d\n- [ ] e', 'c', 'out'), '- [ ] a\n  - b\n- [ ] c\n  - d\n- [ ] e');
  assert.equal(move('- a\n  - [ ] b', 'b', 'out'), '- a\n- b');
});
