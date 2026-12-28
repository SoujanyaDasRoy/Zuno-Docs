import { Editor } from '@tiptap/core';
import { history } from '@tiptap/pm/history';
import { NodeSelection } from '@tiptap/pm/state';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import temml from 'temml';
import type { Piece } from '../library/types.ts';
import { cleanTex, mistakeIn, moveFormula, oneStep, TYPED } from './formula.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';

/** A document in short: text as it is, formulas between { and }. */
const say = (piece: Piece): string =>
  piece.type === 'formula' ? `{${piece.attrs!.tex}}` : piece.type === 'equation' ? `{{${piece.attrs!.tex}}}` : (piece.text ?? piece.content?.map(say).join('') ?? '');
const read = (text: string) => fromMarkdown(text).body.content!.map(say);
const trip = (text: string) => read(toMarkdown({ title: 'T', body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] } } as never))[0];

test('formulas have the signs in Markdown that other programs use', () => {
  assert.deepEqual(read('$$\n\\frac{1}{2}\n$$'), ['{{\\frac{1}{2}}}']);
  assert.deepEqual(read('Before\n$$x$$\nAfter'), ['Before', '{{x}}', 'After']);
  assert.deepEqual(read('So $x^2$ is $\\text{\\$5}$, and $$y$$ too.'), ['So {x^2} is {\\text{\\$5}}, and {y} too.']);
  assert.deepEqual(read('Type `$x$` here'), ['Type $x$ here']);
});

test('money is not a formula', () => {
  for (const text of ['It costs $5 and $6.', 'US$20 and C$30', 'A $ alone', '$5-$6', '5$ or 6$']) assert.deepEqual(read(text), [text]);
  // Text that does look like a formula keeps its signs on the way out and back in.
  for (const text of ['from $5 to 6$', '$$ and $$', '$x$', 'a\\$b$']) assert.equal(trip(text), text);
  assert.match(toMarkdown({ title: 'T', body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '$5 and $6' }] }] } } as never), /\n\$5 and \$6\n/);
});

test('typing $x^2$ makes a formula, and typing an amount of money does not', () => {
  const typed = (text: string) => TYPED.exec(text)?.[2];
  assert.equal(typed('So $x^2$'), 'x^2');
  assert.equal(typed('$a$'), 'a');
  assert.equal(typed('($\\frac{1}{2}$'), '\\frac{1}{2}');
  for (const text of ['$5 and $', '$5-$', '$5k-$', '$5k/$', '$5$', 'US$5k$', '$ a $', '$$', '\\$a$']) assert.equal(typed(text), undefined, text);
});

test('a document with formulas survives a trip through Markdown', () => {
  const text = 'A visit costs $\\frac{1071}{18 \\times 14}$ pounds.';
  const body: Piece = { type: 'doc', content: [...fromMarkdown(text).body.content!, { type: 'equation', attrs: { tex: 'a\\\\\n\nb' } }, { type: 'equation', attrs: { tex: 'x^2' } }] };
  const back = fromMarkdown(toMarkdown({ title: 'T', body } as never)).body;
  assert.deepEqual(back.content!.map(say), ['A visit costs {\\frac{1071}{18 \\times 14}} pounds.', '{{a\\\\\nb}}', '{{x^2}}']);
});

test('dollar signs around a pasted formula go away', () => {
  assert.equal(cleanTex('$x^2$'), 'x^2');
  assert.equal(cleanTex('$$x^2$$'), 'x^2');
  assert.equal(cleanTex('\\$5'), '\\$5');
  assert.equal(cleanTex('$'), '$');
});

test('a mistake is told in plain words', () => {
  const told = (tex: string) => {
    try {
      temml.renderToString(tex, { throwOnError: true });
    } catch (error) {
      return mistakeIn(error, tex);
    }
  };
  assert.equal(told('\\frac{1071}{18 \\times 14} = 4.25'), undefined);
  assert.equal(told('\\sqrt{2'), 'A } is missing at the end.');
  assert.equal(told('\\frac{1'), 'A } is missing at the end.');
  assert.equal(told('\\sqrt[3'), 'A ] is missing at the end.');
  assert.equal(told('\\frac{1}'), 'Something is missing at the end.');
  assert.equal(told('a}'), 'There is a } too many.');
  assert.equal(told('x^'), 'Something is missing after ^.');
  assert.equal(told('\\foo'), 'Zuno doesn’t know \\foo.');
  assert.equal(told('\\left( a'), '\\left needs a \\right.');
  assert.equal(told('\\begin{matrix} a'), '\\begin needs an \\end.');
  assert.equal(told('\\begin{nope}x\\end{nope}'), 'Zuno doesn’t know \\begin{nope}.');
  assert.equal(told('a^b^c'), 'Two powers in a row. Put { } around the first part.');
  assert.equal(told('a & b'), '& can’t stand here.');
  assert.equal(told('\\'), 'After \\ comes a name, as in \\pi.');
  assert.equal(mistakeIn(new Error('something new'), 'x'), 'Zuno can’t read this formula yet.');
});

test('a formula moves between its own line and the text, and back to the very same place', () => {
  const start = (markdown: string) => {
    const editor = new Editor({ element: null, extensions: schema, content: fromMarkdown(markdown).body });
    let pos = 0;
    editor.state.doc.descendants((node, at) => void (/^(equation|formula)$/.test(node.type.name) && (pos = at)));
    let back: ReturnType<typeof moveFormula>['back'] | undefined;
    const move = () => {
      const moved = moveFormula(editor.state, pos, back);
      editor.view.dispatch(moved.tr);
      ({ pos, back } = moved);
      assert.ok(editor.state.selection instanceof NodeSelection, 'the formula stays selected');
      editor.state.doc.check();
      return (editor.getJSON() as Piece).content!.map(say);
    };
    return { editor, move, write: (tex: string) => editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, 'tex', tex)) };
  };
  const inside = start('A visit costs $x$ pounds.\n\nMore');
  assert.deepEqual(inside.move(), ['A visit costs ', '{{x}}', ' pounds.', 'More']);
  inside.write('y');
  assert.deepEqual(inside.move(), ['A visit costs {y} pounds.', 'More'], 'back in the middle of its sentence, as it is now');
  assert.deepEqual(inside.move(), ['A visit costs ', '{{y}}', ' pounds.', 'More']);

  assert.deepEqual(start('A visit costs\n\n$$x$$\n\nMore').move(), ['A visit costs {x}', 'More'], 'behind the text above it');
  assert.deepEqual(start('$$x$$\n\nMore').move(), ['{x}', 'More'], 'or in a paragraph of its own');
  assert.deepEqual(start('$x$').move(), ['{{x}}'], 'and it leaves no empty lines behind');
  assert.deepEqual(start('- $x$').move(), ['{{x}}'], 'also in a list, where the first line stays');
});

test('everything done to a formula while its box was open is one step to undo', () => {
  const at = (markdown: string) => {
    const editor = new Editor({ element: null, extensions: schema, content: fromMarkdown(markdown).body });
    // Without a page around it, an editor leaves its undo history out.
    editor.registerPlugin(history());
    return editor;
  };
  const words = (editor: Editor) => (editor.getJSON() as Piece).content!.map(say);
  /** Changes the document the way the box does: without the undo history noticing. */
  const quiet = (editor: Editor, change: (tr: Editor['state']['tr']) => void) => {
    const { tr } = editor.state;
    change(tr);
    editor.view.dispatch(tr.setMeta('addToHistory', false));
  };

  const editor = at('One $x$ two\n\nMore');
  const before = editor.state.doc;
  quiet(editor, (tr) => tr.setNodeAttribute(5, 'tex', 'x^'));
  quiet(editor, (tr) => tr.setNodeAttribute(5, 'tex', 'x^2'));
  editor.view.dispatch(moveFormula(editor.state, 5).tr.setMeta('addToHistory', false));
  const { selection } = editor.state;
  oneStep(editor, before);
  assert.deepEqual(words(editor), ['One ', '{{x^2}}', ' two', 'More']);
  assert.ok(editor.state.selection.eq(selection), 'the cursor stays where it was');
  editor.commands.undo();
  assert.deepEqual(words(editor), ['One {x} two', 'More']);
  assert.equal(editor.can().undo(), false, 'and nothing else is left to undo');
  editor.commands.redo();
  assert.deepEqual(words(editor), ['One ', '{{x^2}}', ' two', 'More']);

  const fresh = at('Text');
  const empty = fresh.state.doc;
  quiet(fresh, (tr) => tr.insert(6, schemaNode(fresh, 'equation', 'y')));
  oneStep(fresh, empty);
  fresh.commands.undo();
  assert.deepEqual(words(fresh), ['Text'], 'a new formula goes away in one step too');

  const same = at('Text');
  oneStep(same, same.state.doc);
  assert.equal(same.can().undo(), false, 'a box that changed nothing leaves nothing to undo');
});

const schemaNode = (editor: Editor, name: string, tex: string) => editor.schema.nodes[name].create({ tex });
