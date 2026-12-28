import { getSchema } from '@tiptap/core';
import { history, undo } from '@tiptap/pm/history';
import { EditorState } from '@tiptap/pm/state';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, h, mark, p, table, todo } from '../library/build.ts';
import { sample } from '../library/sample.ts';
import type { Doc, Piece } from '../library/types.ts';
import { fromMarkdown, toMarkdown } from './markdown.ts';
import { changes, extras, reader, swap } from './rewrite.ts';
import { schema } from './schema.ts';

const { docs } = sample();
const rules = getSchema(schema);
/** The same document as the editor would write it. */
const tidy = (body: Piece): Piece => {
  const node = rules.nodeFromJSON(body);
  node.check();
  return node.toJSON();
};
const made = (...content: Piece[]): Doc => ({ ...docs[0], title: 'T', body: tidy({ type: 'doc', content }) });
/** What is left of a document after someone changed its Markdown like this. */
const after = (doc: Doc, ...changes: [string, string][]) => {
  const { text, read } = reader(doc);
  let next = text;
  for (const [old, now] of changes) {
    assert.ok(next.includes(old), `“${old}” is in ${text}`);
    next = next.replace(old, () => now);
  }
  return tidy(read(next).body).content!;
};
const say = (piece: Piece): string => piece.text ?? (piece.content ?? []).map(say).join('');
/** The words that have this mark, each run on its own. */
const marked = (pieces: Piece[], type: string): string[] =>
  pieces.flatMap((c) => (c.text ? (c.marks?.some((m) => m.type === type) ? [c.text] : []) : marked(c.content ?? [], type)));
const about = (id: string, words: string) => mark('comment', words, { id });
const blue = (words: string) => mark('ink', words, { value: 'blue' });
const cell = (words: string, attrs = {}): Piece => ({ type: 'tableCell', attrs, content: [p(...(words ? [words] : []))] });
const row = (...content: Piece[]): Piece => ({ type: 'tableRow', content });

test('text that nobody changed stays exactly what it was', () => {
  for (const doc of docs) {
    const { text, read } = reader(doc);
    assert.deepEqual(tidy(read(text).body), tidy(doc.body), doc.title);
    const more = tidy(read(`${text}\nOne more line.\n`).body).content!;
    assert.deepEqual(more.slice(0, -1), tidy(doc.body).content, doc.title);
    assert.equal(say(more.at(-1)!), 'One more line.');
  }
});

test('things Markdown leaves out come through too, while other parts change', () => {
  const odd = [
    { ...p('Ends with a space '), attrs: { textAlign: 'center' } },
    p(),
    p(),
    bullets('one'),
    bullets('another list'),
    { type: 'table', content: [row(cell('a'), cell('wide', { colspan: 2, hue: 'blue' })), row(cell('', { rowspan: 2 }), cell('b'), cell('c')), row(cell('d'), cell('e'))] },
    p('1. not a list'),
    p('    far from the edge'),
    { type: 'figure', attrs: { src: 'picture:a', alt: 'A lamp', wide: 40, side: 'left', crop: [10, 10, 50, 50] } },
    p(),
  ];
  const doc = made(p('Start'), ...odd, p('Finish'));
  const now = after(doc, ['Start', 'Begin'], ['Finish', 'The end']);
  assert.deepEqual(now.slice(1, -1), doc.body.content!.slice(1, -1));
  assert.deepEqual([say(now[0]), say(now.at(-1)!)], ['Begin', 'The end']);
});

test('changing a word leaves the look of the others', () => {
  const doc = made({ ...p('Open ', about('x', 'three nights'), ' a week, in ', blue('one warm room'), '.'), attrs: { textAlign: 'center' } });
  const [line] = after(doc, ['a week', 'each week']);
  assert.deepEqual([say(line), line.attrs!.textAlign], ['Open three nights each week, in one warm room.', 'center']);
  assert.deepEqual([marked([line], 'comment'), marked([line], 'ink')], [['three nights'], ['one warm room']]);
  // New words take on the look of what they replace, or of what they stand between.
  assert.deepEqual(marked(after(doc, ['one warm', 'a warm']), 'ink'), ['a warm room']);
  assert.deepEqual(marked(after(doc, ['warm room', 'warm, dry room']), 'ink'), ['one warm, dry room']);
  assert.deepEqual(marked(after(doc, ['nights a', 'nights or days a']), 'comment'), ['three nights']);
  const spaced = made(p(' ', mark('highlight', 'Six'), '  ', mark('bold', 'warm'), '  rooms '));
  assert.deepEqual(after(spaced, ['**warm** ', '']).map(say), [' Six   rooms ']);
  assert.deepEqual(marked(after(doc, ['one warm room', 'one **warm** room']), 'bold'), ['warm']);
});

test('something new doesn’t take over the look of something old', () => {
  const doc = made({ ...p(about('x', 'Six weeks')), attrs: { textAlign: 'end' } }, p('Then we ask again.'));
  const [first, second] = after(doc, ['Six weeks', 'Something else altogether']);
  assert.deepEqual([say(first), first.attrs!.textAlign, marked([first], 'comment'), say(second)], ['Something else altogether', null, [], 'Then we ask again.']);
  // One word in common is little, however often it comes back.
  assert.deepEqual(marked(after(doc, ['Six weeks', 'We need weeks, weeks, weeks and weeks to get everybody around one table']), 'comment'), []);
});

test('the other lines of a list or table keep theirs', () => {
  const list = made(todo(['x Call the caretaker'], ['Measure ', about('x', 'the side door')], ['Find two people']));
  const [tasks] = after(list, ['[x] Call', '[ ] Call'], ['Find two people', 'Find three people\n- [ ] Buy tea']);
  assert.deepEqual(tasks.content!.map((item) => [item.attrs!.checked, say(item)]), [
    [false, 'Call the caretaker'],
    [false, 'Measure the side door'],
    [false, 'Find three people'],
    [false, 'Buy tea'],
  ]);
  assert.deepEqual(marked([tasks], 'comment'), ['the side door']);

  const nights = table(['Night', 'Who'], ['Tuesday', 'Meera'], ['Saturday', 'Nobody']);
  nights.content![2].content![1].attrs = { hue: 'yellow', colwidth: [120] };
  const [grid] = after(made(nights), ['Meera', 'Tomas'], ['Saturday', 'Sunday']);
  assert.deepEqual(grid.content!.map(say), ['NightWho', 'TuesdayTomas', 'SundayNobody']);
  assert.deepEqual(grid.content![2].content![1].attrs!.hue, 'yellow');
});

test('joined cells stay joined, unless you write in the place they cover', () => {
  const grid = { type: 'table', content: [row(cell('Night'), cell('Hours'), cell('Who')), row(cell('Tuesday'), cell('6 to 12', { rowspan: 2, hue: 'blue' }), cell('Meera')), row(cell('Thursday'), cell('Tomas'))] };
  const [same] = after(made(grid), ['Tomas', 'Asha']);
  assert.deepEqual(same.content!.map((r) => r.content!.map((c) => [say(c), c.attrs!.rowspan, c.attrs!.hue])), [
    [['Night', 1, null], ['Hours', 1, null], ['Who', 1, null]],
    [['Tuesday', 1, null], ['6 to 12', 2, 'blue'], ['Meera', 1, null]],
    [['Thursday', 1, null], ['Asha', 1, null]],
  ]);
  // A table without a head gets an empty one in Markdown. That one goes again, unless you write in it.
  const [headed] = after(made(grid), ['|          |', '| Rota     |']);
  assert.deepEqual(headed.content!.map((r) => r.content!.map((c) => c.type)[0]), ['tableHeader', 'tableCell', 'tableCell', 'tableCell']);
  const [split] = after(made(grid), ['| Thursday |         |', '| Thursday | 8 to 12 |']);
  assert.deepEqual(split.content!.map((r) => r.content!.map((c) => [say(c), c.attrs!.rowspan]).join(' ')), ['Night,1 Hours,1 Who,1', 'Tuesday,1 6 to 12,1 Meera,1', 'Thursday,1 8 to 12,1 Tomas,1']);
});

test('a picture keeps its size when its words change, and loses its crop with another picture', () => {
  const doc = made({ type: 'figure', attrs: { src: 'picture:a', alt: 'A lamp', wide: 40, side: 'left', crop: [10, 10, 50, 50] }, content: [{ type: 'text', text: 'By the window' }] });
  const look = ([{ attrs }]: Piece[]) => [attrs!.src, attrs!.alt, attrs!.wide, attrs!.crop];
  assert.deepEqual(look(after(doc, ['A lamp', 'A green lamp'])), ['picture:a', 'A green lamp', 40, [10, 10, 50, 50]]);
  assert.deepEqual(look(after(doc, ['picture:a', 'https://example.org/b.png'])), ['https://example.org/b.png', 'A lamp', 40, null]);
});

test('lines keep the direction they came with', () => {
  const line = (dir: string, text: string): Piece => ({ ...p(text), attrs: { dir } });
  const doc = { ...docs[0], title: 'T', body: { type: 'doc', content: [line('rtl', '2026 یہ'), line('auto', 'Then this')] } };
  const { text, read } = reader(doc);
  const dirs = (next: string) => read(next).body.content!.map((piece) => piece.attrs!.dir);
  assert.deepEqual(dirs(text.replace('Then', 'And')), ['rtl', 'auto']);
  assert.deepEqual(dirs(text.replace('2026', '2027')), ['rtl', 'auto']);
});

test('the title is the first line, and an empty one stays empty', () => {
  assert.equal(reader(docs[0]).read(toMarkdown(docs[0]).replace('Night', 'Late')).title, 'Late reading room');
  const { text, read } = reader({ ...made(p('Words')), title: '' });
  assert.deepEqual([read(text).title, read(text.replace('# Untitled', '# Named')).title], ['', 'Named']);
  // A name with signs in it is still the same name.
  const starred = { ...made(p('Words')), title: '5 * 3 * 2 [draft]' };
  assert.equal(reader(starred).read(toMarkdown(starred)).title, starred.title);
});

test('the result always says what the text says, however someone changes it', () => {
  let seed = 7;
  const any = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const more = ['', 'New words here.', '## A new part', '- one more', '> Said once', '```', '| a | b |', '1. first', '$$', '---', '  - deeper'];
  for (const doc of docs)
    for (let round = 0; round < 40; round++) {
      const { text, read } = reader(doc);
      const lines = text.split('\n');
      for (let change = any(3); change >= 0; change--) {
        const at = 1 + any(lines.length - 1);
        const kind = any(5);
        if (kind === 0) lines.splice(at, 1 + any(3));
        else if (kind === 1) lines.splice(at, 0, more[any(more.length)], ...(any(2) ? [''] : []));
        else if (kind === 2) lines.splice(any(lines.length), 0, ...lines.splice(at, 1 + any(4)));
        else if (kind === 3) lines[at] = (lines[at] ?? '').split(' ').filter(() => any(4)).join(' ');
        else lines[at] = `${lines[at] ?? ''} and more`;
      }
      const next = lines.join('\n');
      const body = tidy(read(next).body);
      const plain = (piece: Piece) => toMarkdown({ ...doc, title: 'T', body: piece });
      assert.equal(plain(body), plain(tidy(fromMarkdown(next).body)), `${doc.title}\n${next}`);
    }
});

test('it says which lines hold something Markdown has no sign for', () => {
  const nights = table(['Night', 'Who'], ['Tuesday', 'Meera'], ['Saturday', '']);
  nights.content![2].content![1].attrs = { hue: 'yellow' };
  const doc = made(h('Plain'), p('A ', about('x', 'word'), '.'), nights, { ...p('In the middle'), attrs: { textAlign: 'center' } }, bullets('one', 'two'));
  const lines = toMarkdown(doc).split('\n');
  const found = extras(doc);
  assert.equal(found.length, lines.length);
  assert.deepEqual(lines.filter((_, i) => found[i].comment), ['A word.']);
  assert.deepEqual(lines.filter((_, i) => found[i].look).map((line) => line.replace(/\s+/g, ' ')), ['| Saturday | |', 'In the middle']);
});

test('words that move somewhere else take their look with them', () => {
  const doc = made(p('One'), p('We read ', about('x', 'a year of notes'), '.'), h('Two'), p(blue('Three')));
  const next = after(doc, ['We read a year of notes.\n\n', ''], ['Three', '- Three\n- We read a year of notes.']);
  assert.deepEqual(next.map(say), ['One', 'Two', 'ThreeWe read a year of notes.']);
  assert.deepEqual([marked(next, 'comment'), marked(next, 'ink')], [['a year of notes'], ['Three']]);
  // Said twice, only one of them is the old one.
  assert.deepEqual(marked(after(doc, ['One', 'We read a year of notes.']), 'comment'), ['a year of notes']);
});

test('it says which words are new', () => {
  const doc = made(p('Open three nights a week'), p(blue('Six weeks')), p('The end'));
  const { text, read } = reader(doc);
  const fresh = (next: string) => {
    const { body, lit } = read(next);
    const node = rules.nodeFromJSON(body);
    return lit.map(([from, to]) => node.textBetween(from, to));
  };
  assert.deepEqual(fresh(text), []);
  assert.deepEqual(fresh(text.replace('three', 'four').replace('Six weeks', 'Six weeks, then we ask')), ['four', ', then we ask']);
  assert.deepEqual(fresh(text.replace('The end', 'A new line\n\nThe end')), ['A new line']);
  assert.deepEqual(fresh(text.replace('The end\n', '').replace('Open', 'The end\n\nOpen')), []);
});

test('the new text comes into the editor in one step, and only where it differs', () => {
  const was = made(p('One room'), p('open late'), p('aa'), p('The end'));
  const put = (...content: Piece[]) => {
    const state = EditorState.create({ doc: rules.nodeFromJSON(was.body), plugins: [history()] });
    const next = rules.nodeFromJSON(made(...content).body);
    const tr = swap(state, next);
    assert.deepEqual(tr.doc.toJSON(), next.toJSON());
    if (!tr.docChanged) return [];
    let after = state.apply(tr);
    undo(after, (back) => (after = after.apply(back)));
    assert.deepEqual(after.doc.toJSON(), state.doc.toJSON());
    const parts: number[][] = [];
    tr.mapping.maps[0].forEach((...part) => parts.push(part));
    return parts;
  };
  assert.deepEqual(put(...was.body.content!), []);
  // "One room" starts at 1 and "open late" at 11. Only the word that changed is touched.
  assert.deepEqual(put(p('One room'), p('open early'), p('aa'), p('The end')), [[16, 20, 16, 21]]);
  assert.deepEqual(put(p('One room'), p('open late'), p('aaa'), p('The end')), [[24, 24, 24, 25]]);
  assert.deepEqual(put(p('One room'), p('open late'), p('The end')), [[22, 26, 22, 22]]);
  put(h('One room'), bullets('open late', 'aa'), table(['The', 'end']));
  put(p());
});

test('it says which lines are as they were, and which words are new in the others', () => {
  assert.deepEqual(changes('# T\n\nOpen three nights\nSame\n', '# T\n\nOpen four nights\nNew line\nSame\n'), [
    { was: 0, lit: [] },
    { was: 1, lit: [] },
    { was: -1, lit: [[5, 9]] },
    { was: -1, lit: [[0, 8]] },
    { was: 3, lit: [] },
    { was: 4, lit: [] },
  ]);
});
