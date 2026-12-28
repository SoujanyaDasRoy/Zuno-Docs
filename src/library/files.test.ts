import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, h, p } from './build.ts';
import { atEnd, describe, filesIn, findFiles, kindOf, leans, opensAs, renamed, sayKind, sift, startOf, timesUsed, usedIn, viewType, type Asset } from './files.ts';
import { sample } from './sample.ts';
import { sizeOf } from './text.ts';
import { DAY } from './when.ts';

const { docs } = sample();
const asset = (name: string, type: string, more: Partial<Asset> = {}): Asset => ({ id: name, name, file: new Blob(['x'], { type }), added: 1, ...more });
const file = (id: string) => ({ type: 'file', attrs: { src: `picture:${id}`, name: id } });
const figure = (id: string) => ({ type: 'figure', attrs: { src: `picture:${id}` } });

test('a file is told by its type, and by its ending where the browser gives none', () => {
  const kinds = [
    ['a.png', 'image/png', 'picture'],
    ['a.m4a', 'audio/x-m4a', 'sound'],
    ['a.MOV', '', 'video'],
    ['a.pdf', 'application/pdf', 'pdf'],
    ['a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'word'],
    ['a.xlsx', '', 'sheet'],
    ['a.csv', 'text/csv', 'sheet'],
    ['a.zip', 'application/zip', 'other'],
    ['notes', '', 'other'],
  ];
  for (const [name, type, kind] of kinds) assert.equal(kindOf(asset(name, type)), kind, name);
  assert.equal(sayKind(asset('a.zip', 'application/zip')), 'ZIP');
  assert.equal(sayKind(asset('notes', '')), 'File');
  assert.equal(sayKind(asset('a.xlsx', '')), 'Spreadsheet');
});

test('a file says what it is, with its ending where that adds something', () => {
  assert.equal(describe(asset('Window.PNG', 'image/png')), 'Picture, PNG');
  assert.equal(describe(asset('First draft.docx', '')), 'Word file, DOCX');
  assert.equal(describe(asset('Quote.pdf', 'application/pdf')), 'PDF');
  assert.equal(describe(asset('Fonts.zip', '')), 'ZIP');
  assert.equal(describe(asset('photo', 'image/jpeg')), 'Picture');
});

test('Word files, web pages, Markdown and plain text can become documents. Everything else goes on a card', () => {
  const ways = [
    ['Letter.docx', '', 'word'],
    ['Form.DOTX', '', 'word'],
    ['With macros.docm', 'application/vnd.ms-word.document.macroenabled.12', 'word'],
    ['Story.html', 'text/html', 'web'],
    ['Story.htm', '', 'web'],
    ['Plan.md', '', 'markdown'],
    ['Plan', 'text/markdown', 'markdown'],
    ['notes.txt', 'text/plain', 'text'],
    // These Zuno can't read yet, or they are something else.
    ['Old letter.doc', 'application/msword', undefined],
    ['Letter.rtf', '', undefined],
    ['Hours.csv', 'text/csv', undefined],
    ['Quote.pdf', 'application/pdf', undefined],
    ['drawing.svg', 'image/svg+xml', undefined],
    ['script.js', 'text/javascript', undefined],
  ] as const;
  for (const [name, type, way] of ways) assert.equal(opensAs(asset(name, type)), way, name);
});

test('sizes read like people say them', () => {
  assert.deepEqual([0, 900, 184_000, 22_400_000, 2_400_000_000].map(sizeOf), ['0 KB', '1 KB', '184 KB', '22.4 MB', '2.4 GB']);
});

test('a file knows where it is used, under which heading, even inside a table or a list', () => {
  const body = doc(p('Start'), h('By the window'), { type: 'bulletList', content: [{ type: 'listItem', content: [p('x'), figure('a')] }] }, file('b'));
  assert.deepEqual([...filesIn({ body })].sort(), ['a', 'b']);
  const all = new Map([
    [docs[0].id, { ...docs[0], body }],
    [docs[1].id, { ...docs[1], body: doc(file('b')), binned: 1 }],
  ]);
  assert.deepEqual(usedIn('a', all).map(({ doc: d, under }) => [d.id, under]), [[docs[0].id, 'By the window']]);
  assert.equal(usedIn('b', all).length, 1);
  assert.deepEqual(usedIn('c', all), []);
  assert.deepEqual([...timesUsed(all)].sort(), [['a', 1], ['b', 1]]);
});

test('a Word file is in use by the document that was made from it', () => {
  const all = new Map([[docs[0].id, { ...docs[0], from: 'letter' }]]);
  assert.deepEqual(usedIn('letter', all), [{ doc: all.get(docs[0].id), under: 'Made from this file' }]);
  assert.equal(timesUsed(all).get('letter'), 1);
  assert.equal(sift({ used: docs[0].id }, all)(asset('letter', '')), true);
  assert.equal(sift({ used: 'none' }, all)(asset('letter', '')), false);
});

test('a text file shows how it starts, whatever its ending. Nothing else pretends to be text', async () => {
  assert.equal(await startOf(new Blob(['name,age\nZoë,31'])), 'name,age\nZoë,31');
  // Cut off in the middle of a letter that takes two bytes.
  assert.equal(await startOf(new Blob(['abcé']), 4), 'abc');
  assert.equal(await startOf(new Blob([new Uint8Array([80, 75, 3, 4, 0, 0, 8])])), undefined);
  assert.equal(await startOf(new Blob([new Uint8Array([255, 216, 255, 224])])), undefined);
  assert.equal(await startOf(new Blob(['{\\rtf1\\ansi Hello}'])), undefined);
  assert.equal(await startOf(new Blob([])), undefined);
});

test('files are found by name, kind, description, keywords and your own facts', () => {
  const all = [
    asset('Window corner.png', 'image/png'),
    asset('Quiet poster.png', 'image/png', { words: ['window display'] }),
    asset('Board.m4a', 'audio/mp4', { about: 'The vote starts at 31:20.' }),
    asset('Old window.png', 'image/png', { binned: 1 }),
    asset('Lamp.png', 'image/png', { facts: [{ name: 'Room', kind: 'words', value: 'Attic' }, { name: 'Paid', kind: 'day', value: '2031-01-15' }] }),
  ];
  const find = (words: string) => findFiles(all, words).map((f) => f.file.name);
  assert.deepEqual(find('window'), ['Window corner.png', 'Quiet poster.png']);
  assert.deepEqual(find('sound vote'), ['Board.m4a']);
  assert.deepEqual(find('attic'), ['Lamp.png']);
  assert.deepEqual(find('15 january'), ['Lamp.png']);
  assert.deepEqual(find('zebra'), []);
  const [first, second] = findFiles(all, 'window');
  assert.deepEqual(first.name, ['', 'Window', ' corner.png']);
  assert.deepEqual(second.line, ['Keyword: ', 'window', ' display']);
});

test('only what can’t run anything opens in a tab: a web page or a drawing there could read your documents', () => {
  const type = (name: string, given = '') => viewType(asset(name, given));
  assert.equal(type('a.pdf', 'application/pdf'), 'application/pdf');
  assert.equal(type('a.pdf'), 'application/pdf');
  assert.equal(type('a.png', 'image/png'), 'image/png');
  assert.equal(type('a.m4a', 'audio/x-m4a'), 'audio/x-m4a');
  assert.equal(type('a.mp4', 'video/mp4'), 'video/mp4');
  assert.equal(type('notes.txt', 'text/plain'), 'text/plain;charset=utf-8');
  assert.equal(type('notes.md'), 'text/plain;charset=utf-8');
  const others = [
    ['a.html', 'text/html'],
    ['a.txt', 'text/html'],
    ['a.png', 'text/html'],
    ['a.pdf', 'text/html'],
    ['a.svg', 'image/svg+xml'],
    ['a.png', 'image/svg+xml'],
    ['a.xml', 'text/xml'],
    ['a.xhtml', 'application/xhtml+xml'],
    ['a.docx', ''],
    ['a.zip', 'application/zip'],
    ['a.mkv', ''],
  ];
  for (const [name, given] of others) assert.equal(type(name, given), undefined, `${name} ${given}`);
});

test('a photo taken with the camera on its side says so', async () => {
  const [START, NOTES, END] = [0xffd8, 0xffe1, 0xffda];
  /** The start of a JPEG file: which way is up, and before it another note, as some cameras write. */
  const photo = (way: number, little: boolean) => {
    const two = (n: number) => (little ? [n & 255, n >> 8] : [n >> 8, n & 255]);
    const four = (n: number) => (little ? [...two(n), 0, 0] : [0, 0, ...two(n)]);
    const big = (n: number) => [n >> 8, n & 255];
    const rows = [[...two(0x10f), ...two(2), ...four(1), ...four(65)], [...two(0x112), ...two(3), ...four(1), ...two(way), 0, 0]];
    const facts = [...'Exif'].map((c) => c.charCodeAt(0)).concat(0, 0, ...(little ? [0x49, 0x49] : [0x4d, 0x4d]), two(42), four(8), two(rows.length), rows.flat());
    const other = [...big(NOTES), ...big(6), 1, 2, 3, 4];
    return new Blob([new Uint8Array([...big(START), ...other, ...big(NOTES), ...big(facts.length + 2), ...facts, ...big(END), 0, 4, 9, 9])]);
  };
  for (const little of [true, false]) {
    assert.equal(await leans(photo(6, little)), true);
    assert.equal(await leans(photo(3, little)), true);
    assert.equal(await leans(photo(1, little)), false);
  }
  // No notes, cut off in the middle, or no photo at all
  assert.equal(await leans(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 4])])), false);
  for (const at of [3, 12, 20, 24, 30, 45]) assert.equal(await leans(photo(6, true).slice(0, at)), false, `${at}`);
  assert.equal(await leans(new Blob(['notes'])), false);
});

test('a file keeps its ending when it gets another name', () => {
  assert.equal(renamed('Lamp', 'Window corner.PNG'), 'Lamp.PNG');
  assert.equal(renamed('Lamp.png', 'Window corner.PNG'), 'Lamp.png');
  assert.equal(renamed('Plan 2.1', 'Plan.pdf'), 'Plan 2.1.pdf');
  assert.equal(renamed('Notes', 'README'), 'Notes');
});

test('files are narrowed down by kind, age, keyword, licence, use and your own facts', () => {
  const now = 100 * DAY;
  const all = [
    asset('a.png', 'image/png', { added: now - 2 * DAY, words: ['winter'], licence: 'Anyone may use it' }),
    asset('b.png', 'image/png', { added: now - 40 * DAY, words: ['winter', 'lamp'] }),
    asset('c.pdf', 'application/pdf', { added: now - 3 * DAY, facts: [{ name: 'Paid', kind: 'yes', value: 'yes' }] }),
  ];
  const used = new Map([[docs[0].id, { ...docs[0], body: doc(figure('b.png')) }]]);
  const left = (filter: Parameters<typeof sift>[0]) => all.filter(sift(filter, used, now)).map((f) => f.id);
  assert.deepEqual(left({}), ['a.png', 'b.png', 'c.pdf']);
  assert.deepEqual(left({ kind: 'picture' }), ['a.png', 'b.png']);
  assert.deepEqual(left({ added: 'week' }), ['a.png', 'c.pdf']);
  assert.deepEqual(left({ word: 'winter', kind: 'picture', added: 'week' }), ['a.png']);
  assert.deepEqual(left({ licence: 'Anyone may use it' }), ['a.png']);
  assert.deepEqual(left({ used: docs[0].id }), ['b.png']);
  assert.deepEqual(left({ used: 'none' }), ['a.png', 'c.pdf']);
  assert.deepEqual(left({ facts: { Paid: 'yes' } }), ['c.pdf']);
});

test('what is added at the end of a document leaves an empty line to write on', () => {
  const empty = { type: 'paragraph' };
  assert.deepEqual(atEnd(doc(p('Words')), file('a')).content, [p('Words'), file('a'), empty]);
  assert.deepEqual(atEnd(doc(p('Words'), empty), file('a')).content, [p('Words'), file('a'), empty]);
  assert.deepEqual(atEnd(doc(empty), file('a')).content, [file('a'), empty]);
});
