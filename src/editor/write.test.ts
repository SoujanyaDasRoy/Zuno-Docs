import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { br, bullets, doc, h, lead, mark, p, quote, steps, table, todo } from '../library/build.ts';
import type { Doc, Piece } from '../library/types.ts';
import { shows } from './figure.ts';
import { along, colours, titled, toHtml, toPage, toText, type Shot } from './write.ts';

const web = (...content: Piece[]) => toHtml(doc(...content), new Map());

test('as a web page, every kind of block is an ordinary element, and what only Zuno knows is noted on it', () => {
  assert.equal(web(lead('First'), h('Part <one>'), p('a', br, 'b & "c"')), '<p class="lead">First</p><h2>Part &lt;one&gt;</h2><p>a<br>b &amp; &quot;c&quot;</p>');
  assert.equal(web({ type: 'heading', attrs: { level: 3, textAlign: 'center', lines: 'tight' }, content: [{ type: 'text', text: 'x' }] }), '<h3 data-lines="tight" style="text-align: center">x</h3>');
  assert.equal(web(quote(p('Said'))), '<blockquote><p>Said</p></blockquote>');
  assert.equal(web(bullets('a'), steps('b')), '<ul><li><p>a</p></li></ul><ol><li><p>b</p></li></ol>');
  assert.equal(web({ ...steps('c'), attrs: { start: 3 } }), '<ol start="3"><li><p>c</p></li></ol>');
  assert.equal(
    web(todo(['x done'], ['open'])),
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" disabled checked></label><div><p>done</p></div></li>' +
      '<li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled></label><div><p>open</p></div></li></ul>',
  );
  assert.equal(web({ type: 'codeBlock', attrs: { language: 'js' }, content: [{ type: 'text', text: 'if (a < b)\n  go()' }] }), '<pre><code class="language-js">if (a &lt; b)\n  go()</code></pre>');
  assert.equal(web({ type: 'horizontalRule' }, { type: 'pageBreak' }), '<hr><div data-break="" style="break-after: page"></div>');
});

test('a table keeps its joined cells, its colours and the width of its columns', () => {
  const cell = (text: string, attrs = {}, type = 'tableCell'): Piece => ({ type, attrs, content: [p(text)] });
  const row = (...content: Piece[]): Piece => ({ type: 'tableRow', content });
  assert.equal(web(table(['A'], ['b'])), '<table><tr><th><p>A</p></th></tr><tr><td><p>b</p></td></tr></table>');
  assert.equal(
    web({ type: 'table', content: [row(cell('a', { colspan: 2, colwidth: [100, 300], hue: 'blue' })), row(cell('b', { rowspan: 2 }), cell('c'))] }),
    '<table><colgroup><col style="width: 25%"><col style="width: 75%"></colgroup><tr><td colspan="2" data-hue="blue"><p>a</p></td></tr><tr><td rowspan="2"><p>b</p></td><td><p>c</p></td></tr></table>',
  );
  // Word wants the width of a column in pixels.
  const wide: Piece = { type: 'table', content: [row(cell('a', { colwidth: [100] }), cell('b', { colwidth: [300] }))] };
  assert.match(toHtml(doc(wide), new Map(), { paper: [600, 900] }), /<col style="width: 150px"><col style="width: 450px">/);
});

test('words keep their looks, their links and their direction. Comments stay behind', () => {
  assert.equal(web(p(mark('bold', 'a'), mark('link', 'b', { href: 'https://x.org/?a=1&b="' }), mark('comment', 'c', { id: '1' }))), '<p><strong>a</strong><a href="https://x.org/?a=1&amp;b=&quot;">b</a>c</p>');
  assert.equal(web(p({ type: 'text', text: 'a', marks: [{ type: 'bold' }, { type: 'italic' }] })), '<p><strong><em>a</em></strong></p>');
  assert.equal(web(p(mark('ink', 'red', { value: 'red' }), mark('points', 'big', { value: 22 }))), '<p><span data-ink="red">red</span><span data-points="22" style="font-size: 2rem">big</span></p>');
  assert.equal(web(p('12. کہانی')), '<p dir="rtl" lang="ur">12. کہانی</p>');
  assert.equal(web(bullets('שלום')), '<ul dir="rtl"><li dir="rtl"><p dir="rtl">שלום</p></li></ul>');
});

test('inside something that runs right to left, a line that doesn’t says so', () => {
  assert.equal(web(quote(p('پڑھنا'), p('Nowhere quiet'))), '<blockquote dir="rtl"><p dir="rtl" lang="ur">پڑھنا</p><p dir="ltr">Nowhere quiet</p></blockquote>');
  assert.equal(web(bullets('שלום', 'Peace'), p('After')), '<ul dir="rtl"><li dir="rtl"><p dir="rtl">שלום</p></li><li dir="ltr"><p>Peace</p></li></ul><p>After</p>');
  assert.match(web(table(['שלום', 'Peace'])), /^<table dir="rtl"><tr><th><p dir="rtl">שלום<\/p><\/th><th><p dir="ltr">Peace<\/p>/);
});

test('an equation is drawn, and stays one that Zuno can read again', () => {
  const html = web({ type: 'equation', attrs: { tex: 'x^2' } }, p('so ', { type: 'formula', attrs: { tex: '\\frac{1}{2}' } }));
  assert.match(html, /^<div data-tex="x\^2"><math[^>]*display="block"[^>]*>.*<msup>.*<\/math><\/div><p>so <span data-tex="\\frac\{1\}\{2\}"><math>?.*<mfrac>.*<\/math><\/span><\/p>$/s);
  // One that isn't finished yet shows what was typed.
  assert.equal(web({ type: 'equation', attrs: { tex: '\\frac{' } }), '<div data-tex="\\frac{"><code>\\frac{</code></div>');
});

test('pictures are inside the file. What can’t be in it leaves its name', () => {
  const figure = (attrs = {}, ...content: Piece[]): Piece => ({ type: 'figure', attrs: { src: 'picture:1', alt: 'The corner', ...attrs }, content });
  const [plain, half, gone] = [figure(), figure({ wide: 50, side: 'left' }, { type: 'text', text: 'By the window' }), figure({ src: 'picture:2' })];
  const shot: Shot = { url: 'data:image/png;base64,AA', width: 400, height: 200 };
  const shots = new Map([[plain, shot], [half, shot]]);
  assert.equal(toHtml(doc(plain), shots), '<figure><img src="data:image/png;base64,AA" alt="The corner" width="400" height="200"></figure>');
  assert.equal(
    toHtml(doc(half), shots),
    '<figure data-wide="50" data-side="left" style="width: 50%; float: left"><img src="data:image/png;base64,AA" alt="The corner" width="400" height="200" style="width: 100%"><figcaption>By the window</figcaption></figure>',
  );
  // On paper it is as big as it is there: half of a text 600 wide, and never higher than the page.
  assert.match(toHtml(doc(half), shots, { paper: [600, 900] }), /<figure [^>]*style="text-align: left"><img [^>]*width="300" height="150"><figcaption>/);
  // Word can't keep a caption with a picture that has words beside it, so only one without a caption gets some.
  const bare = figure({ wide: 50, side: 'left' });
  assert.match(toHtml(doc(bare), new Map([[bare, shot]]), { paper: [600, 900] }), /<img [^>]*width="300" height="150" style="float: left"><\/figure>/);
  assert.match(toHtml(doc(figure()), new Map(), { paper: [600, 900] }), /^<p class="file">The corner<\/p>$/);
  const tall = figure();
  assert.match(toHtml(doc(tall), new Map([[tall, { ...shot, width: 1000, height: 3000 }]]), { paper: [600, 900] }), /width="300" height="900"/);
  assert.equal(toHtml(doc(gone, { type: 'file', attrs: { src: 'picture:3', name: 'Quote.pdf' } }), shots), '<p class="file">The corner</p><p class="file">Quote.pdf</p>');
});

test('the colours are the light ones of the app', () => {
  const css = readFileSync(new URL('../ui/ui.css', import.meta.url), 'utf8');
  const [light] = css.split('.dark {');
  for (const [, id, colour] of colours.matchAll(/\[data-ink='(\w+)'\] \{ color: (#\w+)/g)) assert.match(light, new RegExp(`--t-${id}: ${colour};`));
  for (const [, id, back, ink] of colours.matchAll(/\[data-hue='(\w+)'\] \{ background-color: (#\w+); color: (#\w+)/g))
    assert.match(css, new RegExp(`\\.c-${id} \\{[^}]*--c-soft: ${back};[^}]*--c-ink: ${ink};`));
  assert.equal(colours.match(/data-/g)!.length, 14);
});

test('code is painted by whoever knows its language', () => {
  const code: Piece = { type: 'codeBlock', attrs: { language: 'js' }, content: [{ type: 'text', text: 'a < b' }] };
  const painted = toHtml(doc(code), new Map(), { paint: (text, language) => `<i>${language}, ${text.length}</i>` });
  assert.equal(painted, '<pre><code class="language-js"><i>js, 5</i></code></pre>');
});

test('a saved page has the fonts and colours of the light theme', () => {
  const css = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const named = (text: string) => new Map([...text.matchAll(/(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]));
  const app = named(css('../ui/ui.css').split('.dark {')[0]);
  const page = named(css('./page.css').split('}')[0]);
  assert.ok(page.size > 15);
  for (const [name, value] of page) assert.equal(value, app.get(name), name);
  // And every name that its rules use is there.
  for (const [, name] of (css('./page.css') + css('./words.css')).matchAll(/var\((--(?!t\)|space|own|lines|flow)[\w-]+)/g)) assert.ok(page.has(name), name);
});

test('a list of contents leads to the headings', () => {
  assert.equal(
    web({ type: 'contents' }, h('One'), p('x'), h('Two')),
    '<nav data-contents=""><ul><li><a href="#part-1">One</a></li><li><a href="#part-2">Two</a></li></ul></nav><h2 id="part-1">One</h2><p>x</p><h2 id="part-2">Two</h2>',
  );
});

test('the whole page has its title, and says which letters it uses', () => {
  const page = toPage('Plans & <more>', '<p>x</p>', 'p{margin:0}');
  const top = (title: string) => toHtml(titled({ title, body: doc(p('x')) } as Doc), new Map());
  assert.match(page, /^<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">/);
  assert.match(page, /<title>Plans &amp; &lt;more&gt;<\/title>/);
  assert.match(page, /<body>\n<p>x<\/p>\n<\/body>/);
  assert.equal(top('Plans & <more>'), '<h1 class="title">Plans &amp; &lt;more&gt;</h1><p>x</p>');
  assert.equal(top('کہانی '), '<h1 class="title" dir="rtl" lang="ur">کہانی</h1><p>x</p>');
});

test('plain text has every word, in order, one paragraph from the next by an empty line', () => {
  const body = doc(
    lead('First'),
    h('Part'),
    p('a', br, 'b', mark('bold', 'c')),
    bullets('one', { type: 'paragraph', content: [{ type: 'text', text: 'two' }] }),
    { type: 'orderedList', attrs: { start: 9 }, content: [{ type: 'listItem', content: [p('nine'), bullets('deep')] }, { type: 'listItem', content: [p('ten')] }] },
    todo(['x done'], ['open']),
    table(['What', 'Price'], ['Lamp', '£3']),
    quote(p('Said'), p('twice')),
    { type: 'codeBlock', content: [{ type: 'text', text: 'if a:\n  b' }] },
    { type: 'figure', attrs: { alt: 'x' }, content: [{ type: 'text', text: 'The corner' }] },
    { type: 'figure', attrs: { alt: 'only for people who can’t see it' } },
    { type: 'file', attrs: { name: 'Quote.pdf' } },
    p('so ', { type: 'formula', attrs: { tex: 'x^2' } }),
    { type: 'pageBreak' },
  );
  assert.equal(
    toText(titled({ title: 'Title', body } as Doc)),
    [
      'Title', 'First', 'Part', 'a\nbc', '- one\n- two', '9. nine\n   - deep\n10. ten', '[x] done\n[ ] open', 'What\tPrice\nLamp\t£3', 'Said\n\ntwice', 'if a:\n  b', 'The corner', 'Quote.pdf', 'so x^2',
    ].join('\n\n') + '\n',
  );
});

test('the details of a document say what it shows besides words', () => {
  const figure = (src: string): Piece => ({ type: 'figure', attrs: { src } });
  assert.equal(shows(doc(p('Only words'))), 'None');
  assert.equal(shows(doc(figure('./plan.png'))), '1 picture');
  assert.equal(shows(doc(figure('picture:1'), quote(p('a')), figure('picture:2'), { type: 'file', attrs: { src: 'picture:4', name: 'a.pdf' } })), '2 pictures and 1 file');
});

test('a template is written out under its title. Its name is only what the file is called', () => {
  const doc = { title: 'Name of the evening', template: { name: 'Evening notice', into: null }, body: { type: 'doc', content: [p('Day and time')] } } as unknown as Doc;
  assert.equal(toText(titled(doc)), 'Name of the evening\n\nDay and time\n');
});

test('it says what comes along and what stays behind, for this document', () => {
  const body = doc(h('A'), h('B'), p(mark('link', 'a', { href: 'x:1' }), ' and ', mark('link', 'b', { href: 'x:2' })), table(['a'], ['b']), todo(['c']), { type: 'figure', attrs: { src: 'picture:1' } });
  const night = { body, comments: [{ id: '1' }, { id: '2' }, { id: '3', resolved: true }], heads: { words: { t0: 'Riverside' }, at: 'b1', look: 0, skip: false } } as unknown as Doc;
  assert.deepEqual(along(night, 'word'), {
    comes: ['Headings, the table, the checklist, the picture and links', 'The paper size, the header and the page numbers'],
    stays: '2 comments',
  });
  assert.deepEqual(along(night, 'pdf'), { comes: ['Sheets of A4, just as you see them in Pages', 'Your browser makes the PDF. Choose “Save as PDF” in its window'], stays: '2 comments' });
  assert.deepEqual(along(night, 'web'), { comes: ['Everything you see in Canvas', 'The picture is inside the file, so nothing can go missing'], stays: 'the header, page numbers and 2 comments' });
  assert.deepEqual(along(night, 'markdown'), { comes: ['Headings, the table, the checklist and links', 'The picture, in a ZIP file together with the text'], stays: '2 comments' });
  assert.deepEqual(along(night, 'text'), { comes: ['Every word, in the right order'], stays: 'the picture, links and 2 comments' });
  const noted = { ...night, about: 'One room stays open.', facts: [{ name: 'Status', kind: 'choice', value: 'Waiting' }, { name: 'Budget', kind: 'number', value: '' }] } as Doc;
  assert.equal(along(noted, 'pdf').stays, '2 comments, the description and 1 fact of your own');
  // The pages inside are documents of their own.
  assert.equal(along(night, 'pdf', 1).stays, '1 page inside and 2 comments');

  const bare = { body: doc(p('Only words')), comments: [], paper: { size: 'Letter' }, heads: { words: {}, at: null, look: 0, skip: false } } as unknown as Doc;
  assert.deepEqual(along(bare, 'word'), { comes: ['All the words', 'The paper size'], stays: undefined });
  assert.deepEqual(along(bare, 'markdown'), { comes: ['All the words'], stays: undefined });
  assert.equal(along(bare, 'pdf').comes[0], 'Sheets of Letter paper, just as you see them in Pages');
  // A picture that stands on a website stays there. Markdown gives its address.
  const linked = { ...bare, body: doc({ type: 'figure', attrs: { src: 'https://example.com/a.png' } }) };
  assert.deepEqual(along(linked, 'markdown').comes, ['All the words', 'The address of the picture']);

  const looks = { ...bare, body: doc(p(mark('ink', 'a', { value: 'red' }), mark('points', 'b', { value: 20 }), mark('font', 'c', { value: 'hand' })), { type: 'file', attrs: { src: 'picture:2', name: 'a.pdf' } }) };
  assert.equal(along(looks, 'word').stays, '1 file and Zuno’s fonts');
  assert.deepEqual(along(looks, 'web').stays, '1 file');
  assert.deepEqual(along(looks, 'markdown'), { comes: ['All the words', 'The file, in a ZIP file together with the text'], stays: 'colours, sizes and fonts' });
  assert.equal(along(looks, 'text').stays, '1 file, colours, sizes and fonts');
});
