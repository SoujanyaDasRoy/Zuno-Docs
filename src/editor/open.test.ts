import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, doc, h, mark, p, steps, table, todo } from '../library/build.ts';
import { decode, fromText, lines, read, Refused, tally } from './open.ts';

const bytes = (...all: number[]) => new Uint8Array(all).buffer;

test('plain text: an empty line starts a new paragraph, any other line stays in it', () => {
  assert.deepEqual(fromText('One\r\ntwo\r\n\r\nThree'), doc(p('One', { type: 'hardBreak' }, 'two'), p('Three')));
});

test('text is read in the letters it was saved with', () => {
  assert.equal(decode(new TextEncoder().encode('\uFEFFZoë, کہانی').buffer), 'Zoë, کہانی');
  // What Notepad calls Unicode
  assert.equal(decode(bytes(0xff, 0xfe, 0x5a, 0x00, 0xeb, 0x00)), 'Zë');
  // An old web page says which letters it has. "Zoë’s" as Windows saved it
  const old = bytes(...new TextEncoder().encode('<meta charset="windows-1252">Zo'), 0xeb, 0x92, 0x73);
  assert.equal(decode(old, true), '<meta charset="windows-1252">Zoë’s');
  assert.equal(decode(bytes(0x5a, 0x6f, 0xeb), true), 'Zoë');
  // Plain text says nothing about itself. A wrong guess would spoil it without a word.
  assert.throws(() => decode(bytes(0x5a, 0x6f, 0xeb)));
});

test('the receipt counts what came along', () => {
  const link = (text: string, href: string) => mark('link', text, { href });
  const body = doc(
    h('One'),
    h('Two'),
    p('Words, ', mark('bold', 'bold'), ' and ', mark('italic', 'slanted'), ' ', link('a', 'x:1'), link('b', 'x:1'), ' ', link('c', 'x:2')),
    bullets('a', { type: 'paragraph', content: [{ type: 'text', text: 'b' }] }),
    { type: 'bulletList', content: [{ type: 'listItem', content: [p('in it'), steps('deep')] }] },
    todo(['x done']),
    table(['a', 'b'], ['1', '2']),
    { type: 'figure', attrs: { src: 'picture:1' } },
  );
  assert.deepEqual(tally(body), {
    looks: ['bold', 'italics', '2 links'],
    things: [['2 headings', '2 lists', 'a checklist'], ['a table'], ['a picture']],
  });
  assert.deepEqual(lines(tally(body)), ['All the words', '2 headings, 2 lists and a checklist', '1 table', '1 picture', 'Bold, italics and 2 links']);
  // A phone has less room.
  assert.deepEqual(lines(tally(body), true), ['All the words, bold, italics and 2 links', '2 headings, 2 lists, a checklist, a table and a picture']);
  assert.deepEqual(lines(tally(doc(p('Just words')))), ['All the words']);
});

test('a Markdown file becomes a document, and gives its pictures apart from the text', async () => {
  const dot = 'data:image/png;base64,iVBORw0KGgo=';
  // The second way is how Google Docs writes one.
  const found = await read(new Blob([`# Plan\n\nSix lamps.\n\n![Corner](${dot})\n\n![][image1]\n\n[image1]: <${dot}>\n`]), 'notes', 'markdown');
  assert.equal(found.title, 'Plan');
  const [text, one, two] = found.body.content!;
  assert.equal(text.content![0].text, 'Six lamps.');
  assert.deepEqual([one, two].map((p) => [p.type, p.attrs!.src]), [['figure', 'new:0'], ['figure', 'new:1']]);
  assert.deepEqual(found.pictures.map((p) => [p.type, p.size]), [['image/png', 8], ['image/png', 8]]);
  // Without a title of its own, it is called like the file.
  assert.equal((await read(new Blob(['Just words']), 'notes', 'markdown')).title, 'notes');
});

test('a text file becomes a document just as it is, signs and all', async () => {
  const { title, body, pictures } = await read(new Blob(['# not a title\n\n![a](data:image/png;base64,AA==)']), 'todo', 'text');
  assert.equal(title, 'todo');
  assert.deepEqual(body, doc(p('# not a title'), p('![a](data:image/png;base64,AA==)')));
  assert.equal(pictures.length, 0);
});

test('a file that is too much, or in letters Zuno can’t be sure of, is refused with a reason', async () => {
  const why = (file: Blob, as: Parameters<typeof read>[2]) =>
    read(file, 'x', as).then(
      () => 'opened',
      (error) => (error instanceof Refused ? error.message : 'broke'),
    );
  assert.match(await why({ size: 200_000_001 } as Blob, 'word'), /^is too big\. Zuno opens files up to 200 MB/);
  assert.match(await why(new Blob(['a'.repeat(5_000_001)]), 'text'), /^holds too much text/);
  assert.match(await why(new Blob([new Uint8Array([0x5a, 0x6f, 0xeb])]), 'markdown'), /^isn’t saved as UTF-8/);
  assert.match(await why(new Blob([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0])]), 'word'), /^has a password/);
  assert.equal(await why(new Blob(['This is no Word file at all, only some words.']), 'word'), 'broke');
  // A long picture is no text.
  assert.equal(await why(new Blob([`![a](data:image/png;base64,${'A'.repeat(6_000_000)})`]), 'markdown'), 'opened');
});
