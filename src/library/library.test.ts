import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastDone, madeBy } from './activity.ts';
import { doc, h, p } from './build.ts';
import { askable, choicesFor, factsIn, hueOf, sayFact, waysToAsk, without } from './facts.ts';
import { branch } from './folders.ts';
import { inside } from './library.ts';
import { plain, reorder, tidy } from './list.ts';
import { merge } from './merge.ts';
import { initialsOf, me, youAre } from './people.ts';
import { isLive } from './places.ts';
import { sample, untouched } from './sample.ts';
import { activity, fits, named, search, type Filter } from './search.ts';
import { pack, zip } from './takeout.ts';
import { thingAt } from './links.ts';
import { sizesOf } from './text.ts';
import type { Doc, Fact } from './types.ts';
import { ago, DAY, daysLeft, stays } from './when.ts';

const { docs, folders, tags } = sample();
const base: Doc = { ...docs[0], about: undefined, facts: undefined };
const map = (all: Doc[]) => new Map(all.map((d) => [d.id, d]));
const find = (words: string, all = docs) => search({ docs: map(all), folders, tags }, words);

test('changes to different parts of a document are joined', () => {
  const mine = { ...base, title: 'New title', edited: base.edited + 5, rev: 2 };
  const theirs = { ...base, body: doc(p('New text')), edited: base.edited + 9, rev: 2 };
  const both = merge(base, mine, theirs);
  assert.equal(both?.title, 'New title');
  assert.deepEqual(both?.body, theirs.body);
  assert.equal(both?.edited, theirs.edited);
});

test('changes to the same words are never joined, so both versions are kept', () => {
  const mine = { ...base, body: doc(p('Mine')) };
  const theirs = { ...base, body: doc(p('Theirs')) };
  assert.equal(merge(base, mine, theirs), undefined);
  assert.equal(merge(base, { ...base, title: 'A' }, { ...base, title: 'B' }), undefined);
});

test('two tabs that chose other paper need no second version, but other words at the top of the page do', () => {
  const paper = { size: 'A4', side: false, top: 2.5, right: 2.5, bottom: 2.5, left: 2.5 } as const;
  const heads = { words: {}, at: 'b1', look: 0, skip: false } as const;
  const wide = { ...base, paper: { ...paper, left: 4 }, edited: base.edited + 5 };
  assert.equal(merge(base, wide, { ...base, paper, edited: base.edited + 9 })?.paper?.left, 2.5);
  assert.equal(merge(base, { ...base, heads: { ...heads, words: { t0: 'A' } } }, { ...base, heads: { ...heads, words: { t0: 'B' } } }), undefined);
});

test('editing a document another tab put in the Recycle Bin keeps the edit', () => {
  const both = merge(base, { ...base, body: doc(p('Still here')) }, { ...base, binned: 1 });
  assert.deepEqual(both?.body, doc(p('Still here')));
  assert.equal(both?.binned, 1);
});

test('search needs every word, looks in names and text, and puts title matches first', () => {
  const ids = (words: string) => find(words).map((hit) => hit.doc.id);
  assert.equal(ids('room')[0], 'budget');
  assert.ok(ids('room').includes('letter'));
  assert.deepEqual(ids('kettle returns'), ['handbook']);
  assert.deepEqual(ids('kettle zebra'), []);
  assert.deepEqual(ids('board').slice(0, 1), ['meeting']);
  assert.deepEqual(ids('کہانی'), ['story']);
  const [hit] = find('KETTLE');
  assert.equal(hit.line[1], 'kettle');
  assert.deepEqual(find('', [{ ...base, binned: 1 }, { ...docs[1], template: { name: 'Letter', into: null } }]), []);
  // Found by its tag, so there is no word to point at: show how the text begins.
  const long = 'A first line that goes on for quite a while before it ends.';
  assert.deepEqual(find(tags[0].name, [{ ...base, body: doc(p(long)) }])[0].line, [long, '', '']);
});

const facts: Fact[] = [
  { name: 'Due date', kind: 'day', value: '2027-01-15' },
  { name: 'Status', kind: 'choice', value: 'Waiting', choices: ['Waiting', 'Sent'] },
  { name: 'Budget', kind: 'number', value: '£1,071' },
  { name: 'Board said yes', kind: 'yes', value: 'yes' },
];

test('search finds the description, your own facts, and the folder of a page inside a page', () => {
  const noted = { ...base, about: 'One room stays open.', facts: [{ ...facts[0], value: '2031-01-15' }, ...facts.slice(1)] };
  const page = { ...docs[1], folder: null, parent: base.id };
  assert.deepEqual(find('stays open', [noted])[0].line, ['One room ', 'stays open', '.']);
  assert.deepEqual(find('waiting', [noted])[0].line, ['Status: ', 'Waiting', '']);
  assert.deepEqual(find('15 january', [noted])[0].line, ['Due date: ', '15 January', ' 2031']);
  // Nothing to point at: the description says more than the first line of the text.
  assert.equal(find('', [noted])[0].line[0], 'One room stays open.');
  assert.deepEqual(find('plans', [base, page]).map((hit) => hit.doc.id).sort(), ['budget', 'night']);
});

test('your own facts read like a person would say them, and each name is known once', () => {
  const now = new Date(2027, 0, 9, 23).getTime();
  assert.deepEqual(facts.map((f) => sayFact(f, now)), ['15 January', 'Waiting', '£1,071', 'Yes']);
  assert.equal(sayFact({ name: 'Due date', kind: 'day', value: '' }, now), '');
  const known = factsIn([{ facts }, { facts: [{ name: 'status', kind: 'choice', value: 'Done', choices: ['Done', 'Waiting'] }] }, {}]);
  assert.deepEqual(known.map((f) => f.name), ['Due date', 'Status', 'Budget', 'Board said yes']);
});

test('a choice stays on the list until nothing uses it and you take it off', () => {
  const status = (value: string, choices?: string[]): Fact => ({ name: 'Status', kind: 'choice', value, choices });
  const all = [{ facts: [status('Waiting', ['Waiting', 'Sent'])] }, { facts: [{ ...status('Done'), name: 'status ' }] }, { facts: [status('')] }, {}];
  assert.deepEqual(choicesFor('Status', all), [['Waiting', true], ['Sent', false], ['Done', true]]);
  assert.deepEqual(choicesFor('Room', all), []);
  assert.deepEqual(without(all[0], 'status', 'Sent'), [status('Waiting', ['Waiting'])]);
  // Nothing to save where the choice isn't on the list.
  assert.equal(without(all[1], 'Status', 'Sent'), undefined);
  assert.equal(without({}, 'Status', 'Sent'), undefined);
});

test('a choice has the same colour everywhere, and the usual words have one that fits', () => {
  assert.equal(hueOf('Waiting'), 'yellow');
  assert.equal(hueOf(' waiting'), 'yellow');
  assert.equal(hueOf('Done'), 'green');
  assert.equal(hueOf('Late'), 'pink');
  assert.equal(hueOf('Sent'), 'blue');
  assert.deepEqual(['Urgent', 'Draft'].map(hueOf), ['orange', 'violet']);
  assert.ok(hueOf('منتظر'));
});

test('search filters know your own facts', () => {
  const now = new Date(2027, 0, 9, 23).getTime();
  const due = (id: string, value: string, status: string) => ({ ...base, id, facts: [{ ...facts[0], value }, { ...facts[1], value: status }] });
  const all = [due('a', '2027-01-15', 'Waiting'), due('b', '2027-01-09', 'Sent'), due('c', '2027-01-08', 'Waiting'), due('d', '2027-02-03', ''), { ...base, id: 'e' }];
  const ids = (wanted: Record<string, string>) => all.filter(fits({ facts: wanted }, { docs: map(all), folders }, now)).map((d) => d.id);
  assert.deepEqual(ids({ Status: 'Waiting' }), ['a', 'c']);
  assert.deepEqual(ids({ 'Due date': '2027-01' }), ['a', 'b', 'c']);
  assert.deepEqual(ids({ 'Due date': 'past' }), ['c']);
  assert.deepEqual(ids({ 'Due date': 'week' }), ['a', 'b']);
  assert.deepEqual(ids({ 'Due date': '2027-01', Status: 'Sent' }), ['b']);
  assert.deepEqual(waysToAsk('Status', all, now), [['Sent', 'Sent'], ['Waiting', 'Waiting']]);
  assert.deepEqual(waysToAsk('Due date', all, now), [['past', 'Already past'], ['week', 'Next 7 days'], ['2027-01', 'January'], ['2027-02', 'February']]);
  assert.deepEqual(waysToAsk('Board said yes', [{ facts }], now), [['yes', 'Yes']]);
  // A filter that was taken away again asks for nothing.
  assert.deepEqual(all.filter(fits({ facts: { Status: undefined } }, { docs: map(all), folders }, now)).length, 5);
});

test('an example with facts of your own is yours now, so it stays when the examples go', () => {
  const kept = (days: number, change: (d: Doc) => Partial<Doc>) => {
    const night = sample(Date.now() - days * DAY).docs.find((d) => d.id === 'night')!;
    assert.ok(night.about && night.facts?.some((f) => f.kind === 'day' && f.value));
    return !untouched([{ ...night, ...change(night) }]).length;
  };
  // Its due date was counted from the day it was made.
  assert.equal(kept(0, () => ({})), false);
  assert.equal(kept(40, () => ({ star: false, opened: Date.now() })), false);
  assert.equal(kept(40, () => ({ about: 'Mine' })), true);
  assert.equal(kept(0, (d) => ({ facts: [...d.facts!, { name: 'Room', kind: 'words', value: '' }] })), true);
  // Examples from before they had any.
  assert.equal(kept(3, () => ({ about: undefined, facts: undefined })), false);
});

test('an example that holds a page of yours stays, or the page would go to the Recycle Bin with it', () => {
  const all = sample().docs;
  const night = all.find((d) => d.id === 'night')!;
  const page: Doc = { ...base, id: 'mine', title: 'Mine', folder: null, parent: 'budget', edited: Date.now() };
  const gone = (...more: Doc[]) => untouched([...all, ...more]).map((d) => d.id);
  assert.deepEqual([gone().includes('night'), gone().includes('budget'), gone().length], [true, true, all.length]);
  // It is inside "Room budget", which is inside "Night reading room". So both stay.
  assert.deepEqual([gone(page).includes('night'), gone(page).includes('budget'), gone(page).length], [false, false, all.length - 2]);
  // It is in the bin already, or it isn't inside anything.
  assert.equal(gone({ ...page, binned: 1 }).length, all.length);
  assert.equal(gone({ ...page, parent: undefined }).length, all.length);
  assert.equal(night.folder, 'plans');
});

test('a list can be narrowed down by every fact that has an answer, and by one you already asked for', () => {
  const empty: Fact = { name: 'Room', kind: 'words', value: '' };
  const names = (asked?: Record<string, string | undefined>) => askable([{ facts: [facts[1], empty] }], asked).map((f) => [f.name, f.kind, f.ways.length]);
  assert.deepEqual(names(), [['Status', 'choice', 1]]);
  // Nothing has it any more, but without its button nobody could take the filter away.
  assert.deepEqual(names({ Status: 'Waiting', Paid: 'yes', Late: undefined }), [['Status', 'choice', 1], ['Paid', 'words', 0]]);
});

test('words and characters are counted in every script', () => {
  assert.deepEqual(sizesOf(doc(h('Two words'), p('It’s three, really 👋'))), { words: 5, characters: 29 });
  // Thai puts no spaces between its words.
  assert.equal(sizesOf(doc(p('สวัสดีครับ'))).words, 2);
  assert.deepEqual(sizesOf(doc()), { words: 0, characters: 0 });
});

test('times read like a person would say them', () => {
  const now = new Date(2026, 11, 25, 15, 0).getTime();
  const said = [0, 5 * 60_000, 3 * 3_600_000, DAY, 3 * DAY, 8 * DAY, 34 * DAY, 400 * DAY].map((back) => ago(now - back, now));
  assert.deepEqual(said, [
    'just now',
    '5 minutes ago',
    '3 hours ago',
    'yesterday',
    '3 days ago',
    'last week',
    'on 21 November',
    'on 20 November 2025',
  ]);
});

test('a folder can go anywhere but into itself or a folder inside it', () => {
  assert.deepEqual([...branch(folders, 'plans')], ['plans', 'trial']);
  assert.deepEqual([...branch(folders, 'letters')], ['letters']);
  // Two folders that hold each other must not hang the app.
  assert.equal(branch([{ ...folders[0], parent: 'trial' }, folders[1]], 'plans').size, 2);
});

test('initials come from the first and last name, in any writing', () => {
  const names = ['Asha Rao', ' asha ', 'Ana Maria de la Cruz', '🦊 Fox', ''];
  assert.deepEqual(names.map(initialsOf), ['AR', 'A', 'AC', '🦊F', '']);
});

test('you are who you chose to be, else who your account says, else just You', () => {
  const account = { id: 'n1', name: 'Nila Berg', email: 'nila@example.org', picture: 'https://example.org/nila.png', provider: 'google' } as const;
  assert.deepEqual(youAre(null, {}), { name: 'You', initials: '', hue: 'green', picture: undefined });
  assert.deepEqual(youAre(account, {}), { name: 'Nila Berg', initials: 'NB', hue: 'green', picture: account.picture });
  assert.equal(youAre({ ...account, name: '' }, {}).name, 'nila@example.org');

  const own = { name: 'Captain', hue: 'pink', picture: 'data:image/webp,1' } as const;
  assert.deepEqual(youAre(account, own), { ...own, initials: 'C' });
  // An empty picture means you chose your initials, so the account's picture stays away.
  assert.equal(youAre(account, { picture: '' }).picture, '');
});

test('the Recycle Bin counts its thirty days down, and never says zero', () => {
  const now = Date.now();
  assert.deepEqual([0, 0.5, 26, 29.9, 40].map((days) => daysLeft(now - days * DAY, now)), [30, 30, 4, 1, 1]);
  assert.deepEqual([2, 29.9].map((days) => stays(now - days * DAY, now)), ['In the bin for 28 more days', 'In the bin for 1 more day']);
});

test('a saved sidebar keeps its order, and still shows what a newer version adds', () => {
  const week = { id: 'week', name: 'This week', holds: ['#/doc/night'] };
  const saved = { rows: ['assets', 'gone', 'recents'], sections: ['tags', 'week', 'starred'], off: ['assets'], own: [week] };
  assert.deepEqual(tidy(saved), { rows: ['assets', 'recents', 'inbox'], sections: ['tags', 'week', 'starred', 'folders'], off: ['assets'], own: [week] });
  assert.deepEqual(tidy(null), plain);
});

test('moving lines about leaves the ones you can’t see where they were', () => {
  assert.deepEqual(reorder(['a', 'b', 'c'], ['c', 'b', 'a']), ['c', 'b', 'a']);
  assert.deepEqual(reorder(['starred', 'folders', 'tags'], ['tags', 'folders']), ['starred', 'tags', 'folders']);
});

test('a section shows what is still there, by its newest name', () => {
  const gone = { ...docs[1], binned: Date.now() };
  const holds = [`#/doc/${base.id}`, `#/doc/${gone.id}`, '#/doc/never', `#/folder/${folders[1].id}`, `#/tag/${tags[0].id}`];
  const shown = inside({ id: 's', name: 'This week', holds }, { docs: new Map([base, gone].map((d) => [d.id, d])), folders, tags });
  assert.deepEqual(shown.map((s) => s.kind), ['doc', 'folder', 'tag']);
  assert.deepEqual(shown.map((s) => s.name), [base.title, folders[1].name, tags[0].name]);
  assert.equal(shown[2].hue, tags[0].hue);
});

test('a dragged link says what it points to', () => {
  assert.deepEqual(thingAt('http://localhost:5280/#/folder/plans\r\n'), { kind: 'folder', id: 'plans' });
  assert.equal(thingAt('https://example.org/'), undefined);
});

test('search finds folders, tags and settings by name', () => {
  const find = (words: string) => named([...folders, ...tags], words).map(({ thing, name }) => [thing.id, name[1]]);
  assert.deepEqual(find('board'), [['board', 'board']]);
  assert.deepEqual(find('ing'), [['trial', 'ing'], ['meetings', 'ing'], ['funding', 'ing']]);
  assert.deepEqual(find('no'), [['notices', 'No'], ['meetings', 'no']]);
  assert.deepEqual(find('trial opening'), [['trial', 'trial']]);
  assert.deepEqual(find('zebra'), []);
  const look = { name: 'Look', words: 'dark theme' };
  assert.deepEqual(named([look], 'dark'), [{ thing: look, name: ['Look', '', ''] }]);
  assert.equal(find('').length, folders.length + tags.length);
});

test('search filters can be combined, and a folder counts everything inside it', () => {
  const page = { ...docs[1], id: 'page', folder: null, parent: 'rota' };
  const live = docs.filter(isLive);
  const find = (filter: Filter, all = live) => all.filter(fits(filter, { docs: map(all), folders })).map((d) => d.id);
  assert.deepEqual(find({ folder: 'plans' }), ['night', 'budget', 'rota']);
  assert.deepEqual(find({ folder: 'plans' }, [...live, page]), ['night', 'budget', 'rota', 'page']);
  assert.deepEqual(find({ folder: 'plans', by: 'meera', edited: 'week' }), ['night']);
  assert.deepEqual(find({ tag: 'board', folder: 'letters' }), []);
  assert.deepEqual(find({ made: 'month' }).includes('poetry'), false);
  assert.equal(find({ made: 'month' }).includes('night'), true);
  assert.equal(find({}).length, live.length);
});

test('an example you wrote in, or commented on, is yours and stays', () => {
  const [first, ...rest] = sample(Date.now() - 9 * DAY).docs;
  const looked = { ...first, opened: Date.now(), star: true, folder: null };
  assert.deepEqual(untouched([looked, ...rest]).length, docs.length);
  assert.equal(untouched([{ ...first, title: 'Mine', edited: Date.now() }]).length, 0);
  assert.equal(untouched([{ ...first, binned: 1 }]).length, 0);
  assert.equal(untouched([{ ...first, id: 'other' }]).length, 0);
});

test('a document says who made it, and not who changed it last', () => {
  const { author, ...old } = { ...base, by: 'tomas' };
  assert.deepEqual([author, madeBy({ ...old, author: 'guest' })], ['meera', 'guest']);
  // Browsers still hold documents from before Zuno kept this. Those are your own, or examples.
  assert.deepEqual([madeBy(old), madeBy({ ...old, id: 'other' })], ['meera', me]);
});

test('the download puts every document in its folder, with links and pictures that still work', () => {
  const shot = { address: 'picture:abc', name: 'Lamp', file: new Blob([], { type: 'image/png' }), added: 5 };
  const own = [
    { ...base, id: 'a', title: 'What? A/B', folder: 'trial' },
    { ...base, id: 'b', title: 'Same', folder: 'plans' },
    { ...base, id: 'c', title: 'same', folder: 'plans' },
    { ...base, id: 'd', title: 'Old (1)', folder: 'plans', binned: 1 },
    { ...base, id: 'e', title: 'aux', folder: null },
    { ...base, id: 'f', title: 'nul.txt', folder: null },
  ];
  const text: Record<string, string> = { a: '[Old](#/doc/d) ![Lamp](picture:abc "At night") [Gone](#/doc/zz)', e: '[Same](#/doc/c)' };
  const files = pack({ docs: own, folders: [...folders, { ...folders[2], id: 'p', name: 'pictures' }], files: [shot], versions: [] }, (d) => text[d.id] ?? '');
  assert.deepEqual(files.docs.map((f) => f.name), [
    'Plans/Opening trial/What- A-B.md',
    'Plans/Same.md',
    'Plans/same (2).md',
    'Recycle Bin/Old (1).md',
    'aux_.md',
    'nul_.txt.md',
  ]);
  assert.deepEqual(files.files.map((f) => f.name), ['pictures/Lamp.png']);
  assert.equal(files.docs[0].text, '[Old](../../Recycle%20Bin/Old%20%281%29.md) ![Lamp](../../pictures/Lamp.png "At night") [Gone](#/doc/zz)');
  assert.equal(files.docs[4].text, '[Same](Plans/same%20%282%29.md)');
});

test('the download has the files, templates, old versions and pages inside pages too', () => {
  const at = new Date(2026, 11, 24, 17, 30).getTime();
  const own = [
    { ...base, id: 'a', title: 'Night', folder: 'plans' },
    { ...base, id: 'b', title: 'Rota', folder: null, parent: 'a' },
    { ...base, id: 'c', title: 'Old rota', folder: null, parent: 'b' },
    { ...base, id: 'd', title: 'Notice', folder: null, template: { name: 'Letter', into: 'plans' } },
  ];
  const version = { id: `b/${at}`, doc: 'b', at, by: me, title: 'Rota 1', body: doc(h('Old')) };
  const sound = { address: 'picture:s', name: 'Board.m4a', file: new Blob([], { type: 'audio/mp4' }), added: 5 };
  const files = pack(
    { docs: own, folders, files: [sound], versions: [version, { ...version, id: `b/${at + 1}`, name: 'Sent: v1' }, { ...version, doc: 'gone' }] },
    (d) => (d.id === 'b' ? `${d.title} [Board](picture:s) [Night](#/doc/a)` : ''),
  );
  assert.deepEqual(files.files.map((f) => f.name), ['files/Board.m4a']);
  assert.deepEqual(files.docs.map((f) => f.name), [
    'Plans/Night.md',
    'Plans/Night/Rota.md',
    'Plans/Night/Rota/Old rota.md',
    'Templates/Letter.md',
    'Old versions/Plans/Night/Rota/2026-12-24 17.30.md',
    'Old versions/Plans/Night/Rota/2026-12-24 17.30 Sent- v1.md',
  ]);
  assert.equal(files.docs[1].text, 'Rota [Board](../../files/Board.m4a) [Night](../Night.md)');
  assert.equal(files.docs[4].text, 'Rota 1 [Board](../../../../files/Board.m4a) [Night](../../../../Plans/Night.md)');
});

test('the ZIP file is one that every computer can open', async () => {
  const at = new Date(2026, 11, 25, 15, 30, 8).getTime();
  const bytes = new DataView(await (await zip([{ name: 'a.txt', data: '123456789', at }, { name: 'کہانی.md', data: new Blob(['x']), at }])).arrayBuffer());
  const text = (from: number, length: number) => new TextDecoder().decode(new Uint8Array(bytes.buffer, from, length));
  // The end of the file says how many files there are and where the list of them starts.
  const end = bytes.byteLength - 22;
  assert.equal(bytes.getUint32(end, true), 0x06054b50);
  assert.equal(bytes.getUint16(end + 10, true), 2);
  let row = bytes.getUint32(end + 16, true);
  assert.equal(row + bytes.getUint32(end + 12, true), end);
  const found = [];
  for (let i = 0; i < 2; i++) {
    assert.equal(bytes.getUint32(row, true), 0x02014b50);
    const [sum, size, name, start] = [bytes.getUint32(row + 16, true), bytes.getUint32(row + 24, true), bytes.getUint16(row + 28, true), bytes.getUint32(row + 42, true)];
    assert.equal(bytes.getUint32(start, true), 0x04034b50);
    assert.equal(bytes.getUint32(start + 14, true), sum);
    found.push([text(row + 46, name), sum, text(start + 30 + name, size)]);
    row += 46 + name;
  }
  // 0xcbf43926 is the published check value for "123456789".
  assert.deepEqual(found, [['a.txt', 0xcbf43926, '123456789'], ['کہانی.md', 0x8cdc1683, 'x']]);
  assert.equal(bytes.getUint16(12, true), ((2026 - 1980) << 9) + (12 << 5) + 25);
  assert.equal(bytes.getUint16(10, true), (15 << 11) + (30 << 5) + 4);
});

test('Recents says what happened last: opening, editing, a comment or an answer, or coming back from the Recycle Bin', () => {
  const now = Date.now();
  const at = (minutes: number) => now - minutes * 60_000;
  const d: Doc = { ...base, comments: [], opened: at(60), edited: at(120), by: me };
  assert.match(lastDone(d), /^You opened it/);
  assert.match(lastDone({ ...d, edited: at(30) }), /^You edited it/);
  const talk = { id: 'c', by: me, at: at(20), text: 'Hm', replies: [] };
  // A comment is saved with the document, so that counts as an edit a moment later.
  const said = { ...d, comments: [talk], edited: at(20) + 900 };
  assert.match(lastDone(said), /^You commented on it 20 minutes ago/);
  assert.match(lastDone({ ...said, edited: at(5) }), /^You edited it/);
  const answered = { ...said, edited: at(10), comments: [{ ...talk, replies: [{ by: 'meera', at: at(10), text: 'Yes' }] }] };
  assert.match(lastDone(answered), /commented on it 10 minutes ago/);
  const back = { ...said, back: at(2) };
  assert.match(lastDone(back), /^You put it back 2 minutes ago/);
  assert.equal(activity(back), at(2));
  // Two tabs: putting it back in one doesn't make a second version of what someone writes in the other.
  assert.ok(merge(d, { ...d, back: at(1) }, { ...d, back: at(2), edited: at(1) }));
});
