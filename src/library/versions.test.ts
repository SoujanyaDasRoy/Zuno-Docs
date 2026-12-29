import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, doc, h, p, table, todo } from './build.ts';
import { bothTalks, compare, first, only, settled, whose, withTitle } from './compare.ts';
import { sample, sampleVersions } from './sample.ts';
import type { Piece } from './types.ts';
import { moved, nothingIn, rowsOf, thin, versionOf, type Version } from './versions.ts';
import { day, DAY, time } from './when.ts';

const now = new Date(2026, 11, 26, 12).getTime();
const HOUR = DAY / 24;
const at = (time: number, name?: string) => ({ id: `d/${time}`, at: time, name });

test('old versions: all of two days, then one a day for a month, then one a week. Named ones stay', () => {
  const recent = [1, 5, 20, 40].map((h) => at(now - h * HOUR));
  const days = [at(new Date(2026, 11, 20, 9).getTime()), at(new Date(2026, 11, 20, 17).getTime()), at(new Date(2026, 11, 19, 8).getTime())];
  const weeks = [at(new Date(2026, 9, 5, 9).getTime()), at(new Date(2026, 9, 7, 9).getTime()), at(new Date(2026, 9, 9, 9).getTime(), 'Sent')];
  const older = [at(new Date(2026, 9, 1, 9).getTime())];
  const gone = thin([...recent, ...days, ...weeks, ...older], now);
  // The last one of a day, and of a week, is the one that stays.
  assert.deepEqual(gone, [days[0].id, weeks[0].id]);
  // Doing it again takes nothing more away.
  const left = [...recent, ...days, ...weeks, ...older].filter((v) => !gone.includes(v.id));
  assert.deepEqual(thin(left, now), []);
});

test('a version of an empty document is not worth keeping', () => {
  assert.equal(nothingIn({ title: ' ', body: doc(p()) }), true);
  assert.equal(nothingIn({ title: 'A', body: doc(p()) }), false);
  assert.equal(nothingIn({ title: '', body: doc(p('x')) }), false);
  assert.equal(nothingIn({ title: '', body: doc({ type: 'figure', attrs: { src: 'picture:a' } }) }), false);
});

test('counts the words that came and went', () => {
  assert.deepEqual(moved(doc(p('one two three')), doc(p('one three four five'))), { plus: 2, less: 1 });
  assert.deepEqual(moved(doc(p('a b')), doc(p('b a'))), { plus: 0, less: 0 });
});

test('the list of versions: as it is now, then the old ones, each with the words that came and went', () => {
  const made = now - 3 * DAY;
  const v = (at: number, text: string, name?: string): Version => ({ id: `d/${at}`, doc: 'd', at, by: 'asha', name, title: 'D', body: doc(p(text)) });
  const old = [v(now - HOUR, 'one two three four'), v(now - DAY, 'one two'), v(made + HOUR, 'one two zero')];
  const list = (all: ReturnType<typeof rowsOf>) => all.map(({ version, first, moved }) => [version.at, first, moved]);
  assert.deepEqual(list(rowsOf(v(now, 'one two three four five'), old, made)), [
    [now, false, undefined],
    [now - HOUR, false, { plus: 2, less: 0 }],
    [now - DAY, false, { plus: 0, less: 1 }],
    [made + HOUR, true, { plus: 3, less: 0 }],
  ]);
  // The document as it is now can have a name too. Then it stands in the list once, with that name.
  const same = rowsOf(v(now - HOUR, 'one two three four'), [{ ...old[0], name: 'Sent' }, old[1]], made);
  assert.deepEqual(same.map((r) => r.version.name), ['Sent', undefined]);
  // Where the first version is gone, nobody can say what came with the oldest one.
  assert.deepEqual(list(same)[1], [now - DAY, false, undefined]);
  // A new document has no old ones.
  assert.deepEqual(list(rowsOf(v(now, 'one'), [], now)), [[now, false, undefined]]);
});

test('says the day and the time of a version', () => {
  const then = (...parts: [number, number, number, number]) => new Date(2026, ...parts).getTime();
  assert.equal(day(then(11, 26, 0, 5), now), 'today');
  assert.equal(day(then(11, 25, 23, 5), now), 'yesterday');
  assert.equal(day(then(11, 23, 9, 5), now), '23 December');
  assert.equal(time(then(11, 23, 9, 5)), '9:05');
  assert.equal(time(then(11, 23, 17, 30)), '17:30');
});

test('the example has old versions, and all of them are ones that stay', () => {
  const { docs } = sample(now);
  const old = sampleVersions(now);
  assert.ok(old.length > 3);
  assert.deepEqual(thin(old, now), []);
  for (const v of old) {
    const is = docs.find((d) => d.id === v.doc)!;
    assert.ok(v.at >= is.created && v.at < is.edited);
    assert.ok(compare(withTitle(v), withTitle(versionOf(is))).changes.length, 'every one differs from today');
  }
  assert.deepEqual(old, old.toSorted((a, b) => a.at - b.at));
  assert.equal(new Set(old.map((v) => v.id)).size, old.length);
});

/** What a comparison says: [-gone-] and [+new+], with the number of the change. */
const said = (piece: Piece): string => {
  const change = piece.marks?.find((m) => m.type === 'change')?.attrs ?? (piece.attrs?.change as Record<string, unknown> | undefined);
  const text = piece.text ?? (piece.content ? piece.content.map(said).join('') : `<${piece.type}>`);
  const own = change ? (change.way === 'in' ? `[+${change.n} ${text}+]` : `[-${change.n} ${text}-]`) : text;
  return ['paragraph', 'heading', 'tableRow', 'figure'].includes(piece.type) ? `${own}|` : own;
};

test('comparing shows new and removed words in one text', () => {
  const before = doc(p('Open until eleven, two nights a week.'), h('Costs'), p('Same.'));
  const after = doc(p('Open until midnight, three nights a week, as a trial.'), h('Costs'), p('Same.'));
  const { body, changes } = compare(before, after);
  assert.equal(said(body), 'Open until [-1 eleven-][+1 midnight+], [-2 two-][+2 three+] nights a week[+3 , as a trial+].|Costs|Same.|');
  assert.equal(changes.length, 3);
});

test('words next to each other that changed together are one change', () => {
  const { body } = compare(doc(p('for two short weeks now')), doc(p('for six long months now')));
  assert.equal(said(body), 'for [-1 two short weeks-][+1 six long months+] now|');
});

test('whole paragraphs, pictures and list items that came or went', () => {
  const pic: Piece = { type: 'figure', attrs: { src: 'picture:a' }, content: [{ type: 'text', text: 'Plan' }] };
  const before = doc(p('First.'), p('This one goes away completely.'), bullets('milk', 'bread'), p('Last.'));
  const after = doc(p('First.'), pic, bullets('milk', 'eggs and cheese', 'bread'), p('Last.'));
  const { body, changes } = compare(before, after);
  assert.equal(said(body), 'First.|[-1 This one goes away completely.-]|[+1 Plan+]|milk|[+2 eggs and cheese+]|bread|Last.|');
  assert.equal(changes.length, 2);
});

test('a row added to a table is one change, and other columns make it another table', () => {
  const a = table(['Item', 'Cost'], ['Light', '3']);
  const b = table(['Item', 'Cost'], ['Heat', '18'], ['Light', '3']);
  assert.equal(said(compare(doc(a), doc(b)).body), 'Item|Cost||[+1 Heat+]|[+1 18+]||Light|3||');
  const wide = compare(doc(a), doc(table(['Item', 'Cost', 'Who'], ['Light', '3', 'Me']))).body;
  assert.deepEqual(wide.content!.map((c) => c.type), ['table', 'table']);
});

test('a tick counts as a change, and a new look does not', () => {
  const ticked = compare(doc(todo(['Call'])), doc(todo(['x Call'])));
  assert.equal(ticked.changes.length, 1);
  assert.equal(ticked.changes[0].say, 'Ticked');
  const bold = doc(p({ type: 'text', text: 'Call', marks: [{ type: 'bold' }] }));
  const look = compare(doc(p('Call')), bold);
  assert.equal(look.changes.length, 0);
  assert.deepEqual(look.body, bold);
  assert.equal(compare(doc(p('Costs')), doc(h('Costs'))).changes.length, 0);
});

test('comparing keeps every word of the newer text, whatever happened to it', () => {
  const before = doc(p('The quick brown fox.'), p(), bullets('a', 'b'), h('End'));
  const after = doc(h('End'), bullets('b', 'a'), p('The slow brown fox jumps.'), p());
  const words = (piece: Piece, way: string): string =>
    piece.marks?.some((m) => m.type === 'change' && m.attrs!.way === way) ? '' : (piece.text ?? (piece.content ?? []).map((c) => words(c, way)).join(' '));
  const flat = (text: string) => text.replace(/\s+/g, '');
  const { body } = compare(before, after);
  assert.equal(flat(words(body, 'out')), flat(words(after, '')));
  assert.equal([...flat(words(body, 'in'))].sort().join(''), [...flat(words(before, ''))].sort().join(''));
});

test('another title is a change too, and the first one', () => {
  const text = (title: string, ...lines: string[]) => withTitle({ title, body: doc(...lines.map((line) => p(line))) });
  const { body, changes } = compare(text('Night room', 'Same.'), text('Night reading room', 'Same.', 'New line.'));
  assert.equal(said(body), 'Night [+1 reading +]room|Same.|[+2 New line.+]|');
  assert.equal(changes.length, 2);
  // The title stays apart from the headings in the text, which start at 2.
  assert.deepEqual(body.content!.map((line) => line.attrs?.level), [1, undefined, undefined]);
  assert.equal(compare(text(''), text('A name')).changes.length, 1);
});

test('says who made a change, and when', () => {
  const v = (time: number, by: string, ...text: string[]): Version => ({ id: `d/${time}`, doc: 'd', at: time, by, title: '', body: doc(...text.map((t) => p(t))) });
  const old = v(1, 'asha', 'Open until eleven, two nights a week.', 'This goes.');
  const later = [v(2, 'meera', 'Open until midnight, two nights a week.', 'This goes.'), v(3, 'tomas', 'Open until midnight, three nights a week.')];
  const last = v(4, 'asha', 'Open until midnight, three nights a week, for now.');
  const { changes } = compare(old.body, last.body);
  assert.deepEqual(changes.map((c) => whose(c, old, [...later, last]).by), ['meera', 'tomas', 'asha', 'tomas']);
});

const pic: Piece = { type: 'figure', attrs: { src: 'picture:a' }, content: [{ type: 'text', text: 'Plan' }] };
/** Pairs of texts that differ in every way a comparison knows. */
const twos: [Piece, Piece][] = [
  [doc(p('Open until eleven, two nights a week.'), h('Costs'), p('Same.')), doc(p('Open until midnight, three nights a week, as a trial.'), h('Costs'), p('Same.'))],
  [doc(p('First.'), p('This one goes away completely.'), bullets('milk', 'bread'), p('Last.')), doc(p('First.'), pic, bullets('milk', 'eggs and cheese', 'bread'), p('Last.'))],
  [doc(table(['Item', 'Cost'], ['Light', '3'])), doc(table(['Item', 'Cost'], ['Heat', ''], ['Light', '3']))],
  [doc(todo(['Call'], ['x Pay'])), doc(todo(['x Call'], ['x Pay'], ['Write']))],
  [doc(p('For two weeks now.')), doc(p('For two weeks.'))],
  [doc(p('Three nights a week, starting soon.')), doc(p('Three nights a week,  My own words here.starting soon.'))],
  [doc(table(['Item', 'Cost'], ['Light', '3'])), doc(p('No table any more.'))],
];

test('two versions side by side: all the pieces of one side together are that version again', () => {
  for (const [a, b] of twos) {
    const { body } = compare(a, b);
    assert.deepEqual(settled(body, () => 'out'), a);
    assert.deepEqual(settled(body, () => 'in'), b);
  }
});

test('each change can come from another side, or from both', () => {
  const [[a, b]] = twos;
  const { body } = compare(a, b);
  const choose = (...ways: ('in' | 'out' | 'both')[]) => said(settled(body, (n) => ways[n - 1]));
  assert.equal(choose('out', 'in', 'out'), 'Open until eleven, three nights a week.|Costs|Same.|');
  // Two words that both stay don't run into each other.
  assert.equal(choose('both', 'in', 'in'), 'Open until eleven midnight, three nights a week, as a trial.|Costs|Same.|');
});

test('each side shows its own words, still marked as a change', () => {
  const [[a, b]] = twos;
  const { body } = compare(a, b);
  assert.equal(said(only(body, 'out')), 'Open until [-1 eleven-], [-2 two-] nights a week.|Costs|Same.|');
  assert.equal(said(only(body, 'in')), 'Open until [+1 midnight+], [+2 three+] nights a week[+3 , as a trial+].|Costs|Same.|');
});

test('what only one side has starts as kept, and where both have something the newer one does', () => {
  const [[a, b]] = twos;
  const { changes } = compare(a, b);
  assert.deepEqual(changes.map((c) => first(c, 'out')), ['out', 'out', 'both']);
  assert.deepEqual(changes.map((c) => first(c, 'in')), ['in', 'in', 'both']);
});

test('joining two versions keeps every comment and every answer', () => {
  const c = (id: string, ...answers: string[]) => ({ id, by: 'asha', at: 1, text: id, replies: answers.map((text, at) => ({ by: 'meera', at, text })) });
  const both = bothTalks([c('x', 'one', 'two'), c('y')], [c('x', 'one', 'two', 'three'), c('z')]);
  assert.deepEqual(both.map((t) => [t.id, t.replies.map((r) => r.text)]), [['x', ['one', 'two', 'three']], ['y', []], ['z', []]]);
});
