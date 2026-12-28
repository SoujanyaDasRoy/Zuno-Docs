import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bullets, doc, h, lead, mark, p, quote, steps, table, todo } from '../library/build.ts';
import type { Doc, Piece } from '../library/types.ts';
import { toWord } from './docx.ts';
import { fromWord, xmlIn } from './word.ts';

const make = (body: Piece, more: Partial<Doc> = {}) => ({ title: 'Night reading room', comments: [], body, ...more }) as unknown as Doc;
const write = async (body: Piece, more?: Partial<Doc>, shots = new Map()) => (await toWord(make(body, more), shots)).arrayBuffer();
const inside = async (body: Piece, more?: Partial<Doc>) => xmlIn(await write(body, more));
const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('a document goes to Word and comes back with its structure', async () => {
  const picture: Piece = { type: 'figure', attrs: { src: 'picture:1', alt: 'The corner' }, content: [{ type: 'text', text: 'By the window' }] };
  const body = doc(
    lead('The library closes at six.'),
    h('What people asked for'),
    p(mark('bold', 'Six'), ' ', mark('italic', 'lamps'), ' ', mark('underline', 'soon'), ' ', mark('strike', 'or not'), ' ', mark('highlight', 'please'), ' ', mark('code', 'x = 1'), ' ', mark('link', 'here', { href: 'https://example.org/' })),
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'In this order' }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [p('one'), bullets('deep')] }, { type: 'listItem', content: [p('two')] }] },
    { ...steps('three', 'four'), attrs: { start: 3 } },
    steps('again one'),
    todo(['x asked'], ['bought']),
    quote(p('Nowhere quiet'), p('A note')),
    { type: 'codeBlock', content: [{ type: 'text', text: 'if a:\n  b' }] },
    table(['What', 'Price'], ['Lamp', '£3']),
    picture,
    { type: 'horizontalRule' },
    { type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'text', text: 'Middle' }] },
    { type: 'pageBreak' },
    p('رات کو پڑھنے کے لیے'),
  );
  const { html, pictures } = await fromWord(await write(body, {}, new Map([[picture, { url: pixel, width: 40, height: 20 }]])));
  assert.equal(
    html.replaceAll(/>(?=<(?:[hpuotb]|div|table))/g, '>\n'),
    [
      '<h1 class="title">Night reading room</h1>',
      '<p class="lead">The library closes at six.</p>',
      '<h1>What people asked for</h1>',
      '<p><strong>Six</strong> <em>lamps</em> <u>soon</u> <s>or not</s> <mark>please</mark> <code>x = 1</code> <a href="https://example.org/">here</a></p>',
      '<h2>In this order</h2>',
      '<ul><li>one<ul><li>deep</li></ul></li><li>two</li></ul>',
      '<ol><li value="3">three</li><li value="4">four</li><li value="1">again one</li></ol>',
      '<ul><li><input type="checkbox" checked="checked" /> asked</li><li><input type="checkbox" /> bought</li></ul>',
      '<blockquote><p>Nowhere quiet</p><p>A note</p></blockquote>',
      '<pre>if a:<br />  b</pre>',
      '<table><thead><tr><th><p><strong>What</strong></p></th><th><p><strong>Price</strong></p></th></tr></thead><tbody><tr><td><p>Lamp</p></td><td><p>£3</p></td></tr></tbody></table>',
      '<p style="text-align: center"><img alt="The corner" src="new:0" /></p>',
      '<p class="caption" style="text-align: center">By the window</p>',
      '<hr />',
      '<p style="text-align: center">Middle</p>',
      '<div data-break="true"></div>',
      '<p>رات کو پڑھنے کے لیے</p>',
    ]
      .join('')
      .replaceAll(/>(?=<(?:[hpuotb]|div|table))/g, '>\n'),
  );
  assert.equal(pictures.length, 1);
});

test('the paper, its margins, what stands in them and the page number go along', async () => {
  const paper = { size: 'A5', side: true, top: 2, right: 1, bottom: 2, left: 3 } as const;
  const heads = { words: { t0: 'Riverside', b2: 'Draft' }, at: 'b2', look: 2, skip: true } as const;
  const all = await inside(doc(p('a')), { paper, heads });
  const text = all.get('word/document.xml')!;
  assert.match(text, /<w:pgSz w:w="11906" w:h="8391" w:orient="landscape"\/>/);
  assert.match(text, /<w:pgMar [^>]*w:top="1134" w:right="567" w:bottom="1134" w:left="1701"/);
  assert.match(text, /<w:titlePg\/>/);
  const parts = [...all].filter(([path]) => /word\/(header|footer)\d/.test(path)).map(([, part]) => part.replace(/<w:instrText[^>]*>([^<]*)<\/w:instrText>/g, '{$1}').replace(/<w:tab\/>/g, '|').replace(/<[^>]*>/g, ''));
  assert.deepEqual(parts.sort(), ['Riverside', 'Riverside', '||Draft', '||Draft, {PAGE} of {NUMPAGES}']);
  assert.match(all.get('docProps/core.xml')!, /<dc:title>Night reading room<\/dc:title>/);
});

test('nothing in the margins, nothing in the file for them', async () => {
  const all = await inside(doc(p('a')), { heads: { words: {}, at: null, look: 0, skip: true } });
  assert.deepEqual([...all.keys()].filter((path) => /header|footer/.test(path)), []);
  assert.doesNotMatch(all.get('word/document.xml')!, /<w:titlePg\/>/);
  // Without any choice there is a number at the foot of the page, as in Pages.
  assert.match([...(await inside(doc(p('a'))))].map(([path, part]) => path + part).join(), /word\/footer1\.xml.*PAGE/s);
});

test('colours, sizes, cells and right-to-left words look like they do here', async () => {
  const cell = (text: string, attrs = {}): Piece => ({ type: 'tableCell', attrs, content: [p(text)] });
  const text = (
    await inside(
      doc(
        p(mark('ink', 'red', { value: 'red' }), mark('points', 'big', { value: 18 })),
        { type: 'table', content: [{ type: 'tableRow', content: [cell('a', { hue: 'blue', colwidth: [100] }), cell('b', { colwidth: [300] })] }] },
        p('שלום', mark('code', 'x')),
        { type: 'equation', attrs: { tex: '\\frac{1}{2}' } },
      ),
    )
  ).get('word/document.xml')!;
  assert.match(text, /<w:color w:val="C4232A"\/>/i);
  assert.match(text, /<w:sz w:val="36"\/>/);
  assert.match(text, /<w:shd [^>]*w:fill="DCE8FF"/i);
  // The columns share the width of the text: a quarter and three quarters of 16 cm.
  const [a, b] = [...text.matchAll(/<w:gridCol w:w="(\d+)"/g)].map(([, w]) => Number(w));
  assert.ok(Math.abs(b / a - 3) < 0.02 && Math.abs(a + b - 9071) < 30, `${a} ${b}`);
  // Word would leave a gap under the words of a cell.
  assert.match(text, /<w:tcPr>.*?<\/w:tcPr><w:p><w:pPr><w:pStyle w:val="Cell"\/>/);
  assert.match(text, /<w:rFonts [^>]*w:ascii="Consolas"/);
  assert.match(text, /<w:bidi\/>/);
  assert.match(text, /<m:f>/);
});

test('two tables in a row stay two, and a caption never leaves its picture', async () => {
  const picture: Piece = { type: 'figure', attrs: { src: 'picture:1' }, content: [{ type: 'text', text: 'By the window' }] };
  const file = await write(doc(table(['a'], ['b']), table(['c'], ['d']), picture), {}, new Map([[picture, { url: pixel, width: 10, height: 10 }]]));
  const text = (await xmlIn(file)).get('word/document.xml')!;
  assert.match(text, /<\/w:tbl><w:p\b(?:(?!<w:tbl>).)*<w:tbl>/s);
  assert.match(text, /<w:p\b(?:(?!<\/w:p>).)*<w:keepNext\/>(?:(?!<\/w:p>).)*<w:drawing>/s);
});
