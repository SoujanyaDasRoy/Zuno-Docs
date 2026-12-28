import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AlignmentType,
  CheckBox,
  CommentRangeEnd,
  CommentRangeStart,
  CommentReference,
  DeletedTextRun,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  InsertedTextRun,
  LevelFormat,
  Math as Formula,
  MathRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  type IPropertiesOptions,
} from 'docx';
import { zip } from '../library/takeout.ts';
import { fromWord } from './word.ts';

type Child = Paragraph | Table;
const make = async (children: Child[], more: Partial<IPropertiesOptions> = {}, section = {}) =>
  Packer.toArrayBuffer(new Document({ ...more, sections: [{ ...section, children }] }));
const t = (text: string, look = {}) => new TextRun({ text, ...look });
const p = (...children: (TextRun | ExternalHyperlink)[]) => new Paragraph({ children });
const cell = (text: string, more = {}) => new TableCell({ children: [new Paragraph(text)], ...more });
const pixel = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const numbered = {
  config: [{ reference: 'n', levels: [0, 1].map((level) => ({ level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: AlignmentType.START })) }],
};
const step = (text: string, level = 0, instance = 0) => new Paragraph({ text, numbering: { reference: 'n', level, instance } });

test('a Word file keeps its title, headings, lists, tables, links and how its words look', async () => {
  const { html } = await fromWord(
    await make([
      new Paragraph({ heading: HeadingLevel.TITLE, children: [t('Letter')] }),
      p(t('We need '), t('six', { bold: true }), t(' lamps, '), t('soon', { italics: true }), t(', '), t('old', { strike: true }), t(', '), t('new', { underline: {} }), t(', '), t('lit', { highlight: 'yellow' }), t('. See '), new ExternalHyperlink({ children: [t('our site')], link: 'https://example.org' })),
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t('What')] }),
      new Paragraph({ text: 'Lamps', bullet: { level: 0 } }),
      new Paragraph({ text: 'One for the desk', bullet: { level: 1 } }),
      new Table({ rows: [new TableRow({ tableHeader: true, children: [cell('What'), cell('Price')] }), new TableRow({ children: [cell('All', { columnSpan: 2 })] })] }),
    ]),
  );
  assert.equal(
    html,
    '<h1 class="title">Letter</h1>' +
      '<p>We need <strong>six</strong> lamps, <em>soon</em>, <s>old</s>, <u>new</u>, <mark>lit</mark>. See <a href="https://example.org">our site</a></p>' +
      '<h1>What</h1><ul><li>Lamps<ul><li>One for the desk</li></ul></li></ul>' +
      '<table><thead><tr><th><p>What</p></th><th><p>Price</p></th></tr></thead><tbody><tr><td colspan="2"><p>All</p></td></tr></tbody></table>',
  );
});

test('quotes, code, check boxes, page breaks and what stands in the middle stay what they are', async () => {
  const styles = { paragraphStyles: ['Quote', 'Code', 'caption'].map((name) => ({ id: name, name })) };
  const { html } = await fromWord(
    await make(
      [
        new Paragraph({ style: 'Quote', children: [t('Said one')] }),
        new Paragraph({ style: 'Quote', children: [t('and another')] }),
        new Paragraph({ style: 'Code', children: [t('a = 1')] }),
        new Paragraph({ style: 'Code', children: [t('  b = 2')] }),
        new Paragraph({ children: [new CheckBox({ checked: true }), t(' Asked')] }),
        new Paragraph({ children: [t('Before'), new PageBreak()] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [t('Middle')] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, heading: HeadingLevel.HEADING_2, children: [t('End')] }),
        new Paragraph({ style: 'caption', children: [t('The window')] }),
      ],
      { styles },
    ),
  );
  assert.equal(
    html,
    '<blockquote><p>Said one</p><p>and another</p></blockquote><pre>a = 1\n  b = 2</pre><p><input type="checkbox" checked="checked" /> Asked</p>' +
      '<p>Before<div data-break="true"></div></p><p style="text-align: center">Middle</p><h2 style="text-align: end">End</h2><p class="caption">The window</p>',
  );
});

test('the numbers of a list go on after a paragraph, and start again in a new list', async () => {
  const { html } = await fromWord(
    await make([step('one'), step('deep', 1), step('two'), p(t('Wait a week.')), step('three'), step('deep again', 1), step('first', 0, 1), step('second', 0, 1)], { numbering: numbered }),
  );
  const values = [...html.matchAll(/<li value="(\d+)">([\w ]+)/g)].map(([, n, text]) => `${n} ${text}`);
  assert.deepEqual(values, ['1 one', '1 deep', '2 two', '3 three', '1 deep again', '1 first', '2 second']);
});

test('pictures come out of the text, each with its description', async () => {
  const picture = new ImageRun({ type: 'png', data: pixel, transformation: { width: 10, height: 10 }, altText: { name: 'a', title: 'a', description: 'The corner' } });
  const { html, pictures } = await fromWord(await make([new Paragraph({ children: [picture] })]));
  assert.equal(html, '<p><img alt="The corner" src="new:0" /></p>');
  assert.deepEqual(pictures.map((b) => [b.type, b.size]), [['image/png', pixel.length]]);
});

test('it says what stayed behind', async () => {
  const plain = await fromWord(await make([p(t('Hello'))]));
  assert.deepEqual(plain.behind, ['The font']);

  const words = (text: string) => [new Paragraph({ children: [t(text)] })];
  const who = { id: 1, author: 'Meera', date: '2026-12-01T10:00:00Z' };
  const rich = await fromWord(
    await make(
      [
        p(t('Red', { color: 'C4232A' })),
        new Paragraph({ children: [new CommentRangeStart(0), t('This'), new CommentRangeEnd(0), new TextRun({ children: [new CommentReference(0)] })] }),
        new Paragraph({ children: [t('We '), new InsertedTextRun({ ...who, text: 'can' }), new DeletedTextRun({ ...who, text: 'could' })] }),
        new Paragraph({ children: [new Formula({ children: [new MathRun('x+1')] })] }),
      ],
      { comments: { children: [{ id: 0, author: 'Meera', date: new Date(0), children: words('Why?') }] } },
      { headers: { default: new Header({ children: words('Riverside Library') }) }, footers: { default: new Footer({ children: words('Draft 3') }) } },
    ),
  );
  assert.deepEqual(rich.behind, [
    '1 formula',
    '1 comment',
    'Suggested changes. The words are here as if all were accepted',
    'The font and its colours',
    'The header of each page',
    'The footer of each page',
  ]);
  assert.match(rich.html, /We can</);

  // A page number alone is nothing to miss. Zuno has its own.
  const number = new Footer({ children: [new Paragraph({ children: [new TextRun({ children: [PageNumber.CURRENT] })] })] });
  assert.deepEqual((await fromWord(await make([p(t('Hello'))], {}, { footers: { default: number } }))).behind, ['The font']);
});

test('notes at the foot of a page come at the end, without the arrows back', async () => {
  const { html } = await fromWord(
    await make([new Paragraph({ children: [t('Prices'), new FootnoteReferenceRun(1)] })], { footnotes: { 1: { children: [new Paragraph('From November.')] } } }),
  );
  assert.equal(html, '<p>Prices[1]</p><hr /><ol><li><p>From November.</p></li></ol>');
});

test('a damaged file, one with a password and one that would fill the memory all stop with a reason', async () => {
  const good = await make([p(t('Hello'))]);
  await assert.rejects(fromWord(good.slice(0, good.byteLength / 2)));
  await assert.rejects(fromWord(new TextEncoder().encode('only words').buffer));
  await assert.rejects(fromWord(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).buffer), /password/);
  // Any other ZIP file with the ending of a Word file
  await assert.rejects(fromWord(await (await zip([{ name: 'a.txt', data: 'a', at: 0 }])).arrayBuffer()));
  await assert.rejects(fromWord(await (await zip([{ name: 'word/document.xml', data: 'x'.repeat(100_000_001), at: 0 }])).arrayBuffer()), /too much/);
});
