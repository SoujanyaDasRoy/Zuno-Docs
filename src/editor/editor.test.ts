import { Editor, getSchema, type ChainedCommands } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { AllSelection, NodeSelection, TextSelection, type Selection } from '@tiptap/pm/state';
import { CellSelection } from '@tiptap/pm/tables';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mark, p } from '../library/build.ts';
import { sample } from '../library/sample.ts';
import { linesOf } from '../library/text.ts';
import type { Piece } from '../library/types.ts';
import { after, firstLine } from './lines.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { schema } from './schema.ts';

const { docs } = sample();
const words = getSchema(schema);
const valid = (body: unknown) => words.nodeFromJSON(body).check();

test('the editor can read every sample', () => {
  for (const doc of docs) valid(doc.body);
});

test('a document survives a trip through Markdown', () => {
  for (const doc of docs) {
    const back = fromMarkdown(toMarkdown(doc));
    valid(back.body);
    assert.equal(back.title, doc.title);
    assert.deepEqual(linesOf(back.body), linesOf(doc.body), doc.title);
  }
});

test('odd Markdown still becomes a document', () => {
  const read = (text: string) => {
    const { title, body } = fromMarkdown(text);
    valid(body);
    return { title, types: body.content!.map((piece) => piece.type) };
  };
  assert.deepEqual(read(''), { title: '', types: ['paragraph'] });
  assert.deepEqual(read('\uFEFFTitle\r\n=====\r\nText'), { title: 'Title', types: ['paragraph'] });
  assert.deepEqual(read('Before ![A map](map.png) after'), { title: '', types: ['paragraph', 'figure', 'paragraph'] });
});

test('a page break has a sign of its own in Markdown', () => {
  const text = toMarkdown({ ...docs[0], body: { type: 'doc', content: [p('One'), { type: 'pageBreak' }, p('Two')] } });
  const { body } = fromMarkdown(`${text}<!--pagebreak-->\nThree <!-- page break -->`);
  valid(body);
  assert.deepEqual(body.content!.map((piece) => piece.type), ['paragraph', 'pageBreak', 'paragraph', 'pageBreak', 'paragraph']);
});

/** What was read, in one line: "bulletList(listItem(paragraph(b)))". Marks stand in front of the words they are on. */
const drawn = (piece: Piece): string =>
  piece.text === undefined
    ? piece.type + (piece.content ? `(${piece.content.map(drawn).join(' ')})` : '')
    : [...(piece.marks ?? []).map((m) => `${m.type}:`), piece.text].join('');
const read = (text: string) => {
  const { body } = fromMarkdown(`# Title\n\n${text}`);
  valid(body);
  return body.content!.map(drawn).join(' ');
};

test('links keep their words', () => {
  const { body } = fromMarkdown('# T\n\nSee [the *old* map](https://example.org/map "Map"), <https://example.org> and [Rota](#/doc/rota).');
  valid(body);
  assert.deepEqual(linesOf(body), ['See the old map, https://example.org and .']);
  const [first, , , , , , last] = body.content![0].content!.slice(1);
  assert.equal(first.marks![0].attrs!.href, 'https://example.org/map');
  assert.deepEqual([last.type, last.attrs!.id], ['docLink', 'rota']);
});

test('whatever is read fits in a document', () => {
  assert.equal(read('>'), 'blockquote(paragraph)');
  assert.equal(read('- ![A map](map.png)\n- b'), 'bulletList(listItem(paragraph figure) listItem(paragraph(b)))');
  assert.equal(read('## Look ![A map](map.png) here'), 'heading(Look ) figure heading( here)');
  assert.equal(read('[![A badge](badge.svg)](https://example.org) is green'), 'figure paragraph( is green)');
  assert.equal(read('- [ ]\n- [x] b'), 'taskList(taskItem(paragraph) taskItem(paragraph(b)))');
  assert.equal(read('```\n- [ ]\n```'), 'codeBlock(- [ ])');
  assert.equal(read('J. Smith wrote this\n\n3. c\n4. d'), 'paragraph(J. Smith wrote this) orderedList(listItem(paragraph(c)) listItem(paragraph(d)))');
  assert.equal(read('> so. it goes\nand on'), 'blockquote(paragraph(so. it goes and on))');
  assert.equal(read('>     1. far away\nand on'), 'blockquote(codeBlock(1. far away)) paragraph(and on)');
  assert.equal(read('| a |\n| --- |\n| c<br>d |'), 'table(tableRow(tableHeader(paragraph(a))) tableRow(tableCell(paragraph(c hardBreak d))))');
});

test('lines that belong together are read as one, unless they end in a break', () => {
  assert.equal(read('One\ntwo **three\nfour**  \nfive'), 'paragraph(One two  bold:three four hardBreak five)');
  assert.equal(read('```\none\ntwo\n```'), 'codeBlock(one\ntwo)');
});

test('text that looks like a sign stays text', () => {
  const cell = (text: string): Piece => ({ type: 'tableCell', content: [p(text)] });
  const same = (...content: Piece[]) => {
    const doc = { ...docs[0], body: { type: 'doc', content } };
    const { body } = fromMarkdown(toMarkdown(doc));
    valid(body);
    assert.equal(body.content!.map(drawn).join(' '), content.map(drawn).join(' '), toMarkdown(doc));
  };
  for (const text of ['1. not a list', '2) nor this', '# not a heading', '- not one', '+ nor this', '-', '---', '> no quote', '    far from the edge', '| a | b |', '[TOC]', '<!-- page break -->', '<b>x</b>', '3 * 4 * 5', '`x`', '[x] y', '~~~', 'C:\\new\\*.txt'])
    same(p('Before'), p(text), { type: 'bulletList', content: [{ type: 'listItem', content: [p(text.trimStart())] }] });
  same(p('A', { type: 'hardBreak' }, '- b', { type: 'hardBreak' }, '==='));
  same(p(mark('code', '- e')));
  const inked = p(mark('ink', '1', { value: 'blue' }), '. d');
  assert.equal(read(toMarkdown({ ...docs[0], body: { type: 'doc', content: [inked] } }).split('\n\n')[1]), 'paragraph(1. d)');
  for (const text of ['Room #', '#', '']) same({ type: 'heading', attrs: { level: 2 }, content: text ? [{ type: 'text', text }] : undefined });
  same({ type: 'table', content: [{ type: 'tableRow', content: [cell('a | b'), cell('- c')] }, { type: 'tableRow', content: [cell('1. d'), cell('e')] }].map((r, i) => (i ? r : { ...r, content: r.content.map((c) => ({ ...c, type: 'tableHeader' })) })) });
});

test('a picture keeps its words, whatever signs are in them', () => {
  const attrs = { src: 'https://example.org/a_(b).png', alt: 'A [big] lamp] \\ "on"\nR&D' };
  const figure = { type: 'figure', attrs, content: [{ type: 'text', text: 'Tom & Jerry <3 "quotes" \\ *stars*' }] };
  const [back] = fromMarkdown(toMarkdown({ ...docs[0], body: { type: 'doc', content: [figure] } })).body.content!;
  assert.deepEqual([back.attrs!.src, back.attrs!.alt, back.content![0].text], [attrs.src, attrs.alt.replace('\n', ' '), figure.content[0].text]);
});

test('a picture in the title goes under it', () => {
  const { title, body } = fromMarkdown('# ![Logo](https://example.org/a.png) My **project**\n\nWords');
  assert.equal(title, 'My project');
  assert.deepEqual(body.content!.map((piece) => piece.type), ['figure', 'paragraph']);
});

test('Markdown the library stumbles over is read all the same', () => {
  assert.equal(read('> 1. \nand on\n> 2. c'), 'blockquote(orderedList(listItem(paragraph)) paragraph(and on 2. c))');
});

test('an empty line stays in its list', () => {
  for (const [type, item, attrs] of [['bulletList', 'listItem'], ['orderedList', 'listItem'], ['orderedList', 'listItem', { type: 'a' }], ['taskList', 'taskItem', { checked: false }]] as const) {
    const list = { type, attrs, content: ['', 'b', '', 'd', ''].map((text): Piece => ({ type: item, attrs, content: [text ? p(text) : { type: 'paragraph' }] })) };
    const doc = { ...docs[0], body: { type: 'doc', content: [list, p('After')] } };
    assert.equal(fromMarkdown(toMarkdown(doc)).body.content!.map(drawn).join(' '), doc.body.content.map(drawn).join(' '), toMarkdown(doc));
    // Also at the very end, inside another list, and with more under it.
    const items = [{ type: item, attrs, content: [p('a'), { type, attrs, content: list.content.slice(0, 2) }] }, { type: item, attrs, content: [{ type: 'paragraph' }, p('b')] }, list.content[0]];
    const deep = { ...docs[0], body: { type: 'doc', content: [{ type, attrs, content: items }] } };
    assert.equal(fromMarkdown(toMarkdown(deep)).body.content!.map(drawn).join(' '), deep.body.content.map(drawn).join(' '), toMarkdown(deep));
  }
});

test('what is under a line of a list stays there', () => {
  for (const [type, item, attrs] of [['bulletList', 'listItem'], ['orderedList', 'listItem'], ['taskList', 'taskItem', { checked: true }]] as const) {
    const list = (...items: Piece[][]): Piece => ({ type, attrs, content: items.map((content) => ({ type: item, attrs, content })) });
    const body = { type: 'doc', content: [list([p(' a'), p('b'), list([p('c')])], [p('  ', mark('bold', 'd')), p('e'), p(' ', mark('code', 'f')), p('g')], [p('h')])] };
    const text = toMarkdown({ ...docs[0], body });
    assert.equal(fromMarkdown(text).body.content!.map(drawn).join(' '), body.content.map(drawn).join(' ').replace(/\( +/g, '('), text);
  }
  // A line that starts with a space, or an empty one, doesn't pull anything along either.
  const boxes = { type: 'taskList', content: ['a', '', 'b'].map((text) => ({ type: 'taskItem', attrs: { checked: false }, content: [text ? p(text) : { type: 'paragraph' }] })) };
  const last = { ...boxes, content: boxes.content.slice(1, 2) };
  const list = { type: 'orderedList', content: [{ type: 'listItem', content: [p('One'), boxes, p('c', { type: 'hardBreak' }, ' *d*')] }, { type: 'listItem', content: [p('Two'), last] }] };
  const text = toMarkdown({ ...docs[0], body: { type: 'doc', content: [list, p(' After'), { ...list, content: list.content.slice(1) }] } });
  const two = 'listItem(paragraph(Two) taskList(taskItem(paragraph)))';
  assert.equal(
    fromMarkdown(text).body.content!.map(drawn).join(' '),
    `orderedList(listItem(paragraph(One) taskList(taskItem(paragraph(a)) taskItem(paragraph) taskItem(paragraph(b))) paragraph(c hardBreak *d*)) ${two}) paragraph(After) orderedList(${two})`,
    text,
  );
});

test('something new never takes the place of what is selected', () => {
  const cell = (text: string): Piece => ({ type: 'tableCell', content: [p(text)] });
  const content: Piece[] = [
    p('one two three'),
    { type: 'figure', attrs: { src: 'map.png' }, content: [{ type: 'text', text: 'four' }] },
    { type: 'figure', attrs: { src: 'bare.png' } },
    { type: 'contents' },
    { type: 'bulletList', content: [{ type: 'listItem', content: [p('five')] }, { type: 'listItem', content: [p('six')] }] },
    { type: 'table', content: [{ type: 'tableRow', content: [cell('seven'), cell('eight')] }] },
    { type: 'horizontalRule' },
  ];
  const adding: Record<string, (chain: ChainedCommands) => ChainedCommands> = {
    table: (c) => c.insertTable({ rows: 2, cols: 2 }),
    figure: (c) => c.insertContent({ type: 'figure', attrs: { src: 'new.png' } }),
    contents: (c) => c.insertContent({ type: 'contents' }),
    horizontalRule: (c) => c.setHorizontalRule(),
    text: (c) => c.insertContent({ type: 'text', text: ' @ ' }),
  };
  const all = (node: Node) => {
    const found: string[] = [];
    node.descendants((n) => void found.push(n.isText ? n.text! : n.type.name));
    return found.sort();
  };
  const places = (doc: Node) => {
    const found: Selection[] = [new AllSelection(doc), TextSelection.create(doc, 5, 8)];
    doc.descendants((n, pos) => void (NodeSelection.isSelectable(n) && found.push(NodeSelection.create(doc, pos))));
    // The cursor in a caption, too: it belongs to the picture.
    doc.descendants((n, pos) => void (n.type.name === 'figure' && found.push(TextSelection.create(doc, pos + 1 + (n.content.size ? 2 : 0)))));
    const cells = found.filter((s) => (s as NodeSelection).node?.type.name === 'tableCell').map((s) => s.from);
    return [...found, CellSelection.create(doc, cells[0], cells[1])];
  };
  const { state } = new Editor({ element: null, extensions: schema, content: { type: 'doc', content } });
  for (const [name, add] of Object.entries(adding))
    places(state.doc).forEach((_, i) => {
      const editor = new Editor({ element: null, extensions: schema, content: { type: 'doc', content } });
      const place = places(editor.state.doc)[i];
      const about = `${name}, with ${(place as NodeSelection).node?.type.name ?? place.constructor.name} selected`;
      editor.view.dispatch(editor.state.tr.setSelection(place));
      const was = all(editor.state.doc).join(' ').split(' ').sort();
      add(editor.chain().command(after)).run();
      editor.state.doc.check();
      const now = all(editor.state.doc).join(' ').split(' ').sort();
      for (const word of was) assert.ok(now.includes(word) && now.splice(now.indexOf(word), 1), `${about}: ${word} is gone`);
      assert.ok(now.includes(name === 'text' ? '@' : name), `${about}: nothing new`);
      editor.destroy();
    });
});

test('the cursor starts in the first line of text, not in a caption or on a contents list', () => {
  const starts = (...content: Piece[]) => {
    const doc = words.nodeFromJSON({ type: 'doc', content });
    const at = firstLine(doc);
    return at === undefined ? at : doc.resolve(at).parent.textContent;
  };
  const figure = { type: 'figure', attrs: { src: 'map.png' }, content: [{ type: 'text', text: 'Map' }] };
  assert.equal(starts(p('One'), p('Two')), 'One');
  assert.equal(starts({ type: 'contents' }, figure, p('One')), 'One');
  assert.equal(starts(figure, { type: 'bulletList', content: [{ type: 'listItem', content: [p('One')] }] }, p('Two')), 'One');
  assert.equal(starts(figure, { type: 'horizontalRule' }), undefined);
});
