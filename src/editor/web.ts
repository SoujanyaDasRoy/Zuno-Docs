import { DOMParser as Reader } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import { fixTables } from '@tiptap/pm/tables';
import { count, wayOf } from '../library/text.ts';
import type { Piece } from '../library/types.ts';
import { rules } from './markdown.ts';

/**
 * Reading HTML: web pages, and what Mammoth makes of Word files. The browser takes the page apart without showing it, so nothing in it runs
 * and nothing is fetched. What Zuno has no place for goes, and the rest is put the way a document has it.
 */

/** Digits and signs that exist as small letters above and below the line. Zuno has no other small letters. */
const SMALL = { sup: ['0123456789+-−()n', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁽⁾ⁿ'], sub: ['0123456789+-−()', '₀₁₂₃₄₅₆₇₈₉₊₋₋₍₎'] };
const HEADS = 'h1, h2, h3, h4, h5, h6';
const LINES = `p, ${HEADS}`;
const TASKS = 'ul[data-type="taskList"]';

/** `name` is the title if the page has none. `behind` says what couldn't come along. */
export function fromHtml(html: string, name: string): { title: string; body: Piece; behind: string[] } {
  const page = new DOMParser().parseFromString(html, 'text/html');
  const articles = page.querySelectorAll('article');
  const root = page.querySelector('main') ?? (articles.length === 1 ? articles[0] : page.body);
  const all = (sign: string) => [...root.querySelectorAll<HTMLElement>(sign)];
  const drop = (sign: string) => all(sign).map((el) => el.remove()).length;
  const open = (el: Element) => el.replaceWith(...el.childNodes);
  /** The same element under another name. */
  const turn = (el: Element, tag: string) => {
    const made = page.createElement(tag);
    for (const key of ['class', 'style', 'data-lines']) if (el.hasAttribute(key)) made.setAttribute(key, el.getAttribute(key)!);
    made.append(...el.childNodes);
    el.replaceWith(made);
    return made;
  };
  const make = (tag: string, ...inside: (Node | string)[]) => {
    const made = page.createElement(tag);
    made.append(...inside);
    return made;
  };
  /** Whether no words stand between the start of one element and another one in it. */
  const leads = (box: Element, el: Element) => {
    const before = page.createRange();
    before.setStart(box, 0);
    before.setEndBefore(el);
    return !before.toString().trim();
  };

  // ---------- what goes ----------
  drop('script, style, template, noscript, link, meta, title, [hidden], [aria-hidden="true"]');
  const menus = drop('nav:not([data-contents]), footer, button, select, textarea, dialog, input:not([type="checkbox"])');
  // Pages that write formulas in LaTeX, such as Wikipedia, keep that in the drawn ones.
  for (const el of all('math')) {
    const tex = el.closest('[data-tex]') ? undefined : el.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    if (!tex) continue;
    const made = make(el.getAttribute('display') === 'block' ? 'div' : 'span');
    made.dataset.tex = tex;
    el.replaceWith(made);
  }
  const drawings = all('svg').filter((el) => !el.closest('a')).length;
  drop('svg');
  let plays = 0;
  for (const el of all('iframe, video, audio, object, embed')) {
    const from = el.getAttribute('src') ?? '';
    if (!/^https?:/i.test(from)) {
      plays++;
      el.remove();
      continue;
    }
    const link = make('a', from);
    link.setAttribute('href', from);
    el.replaceWith(make('p', link));
  }
  // Where a page of a site leads to is of no use without that site.
  for (const a of all('a')) if (!/^(https?|mailto|tel):/i.test(a.getAttribute('href') ?? '')) open(a);
  for (const el of all('[data-comment]')) open(el);
  // A page can't end in the middle of these.
  drop(':is(table, li, blockquote) [data-break]');

  // ---------- lines ----------
  for (const el of all('sup, sub')) {
    const [from, to] = SMALL[el.localName as 'sup'];
    const text = [...el.textContent];
    if (text.every((c) => from.includes(c))) el.textContent = text.map((c) => to[from.indexOf(c)]).join('');
  }
  for (const el of all('pre br')) el.replaceWith('\n');
  for (const el of all('caption')) el.closest('table')!.before(make('p', ...el.childNodes));
  for (const el of all('dt, summary, legend')) turn(el, 'p');
  // The left and the right are the start or the end of a line. Which one, its words say.
  for (const el of all('[style*="text-align"], [align]:not(img, table, hr), center')) {
    const said = el.style.textAlign || el.getAttribute('align')?.toLowerCase() || 'center';
    const side = said === 'end' || said === (wayOf(el.textContent) ? 'left' : 'right') ? 'end' : said === 'center' ? said : '';
    const inside = [...el.querySelectorAll<HTMLElement>(LINES)];
    if (!el.matches(LINES) && !inside.length) {
      inside.push(make('p', ...el.childNodes));
      el.append(inside[0]);
    }
    if (el.matches(LINES)) el.style.textAlign = side;
    else for (const line of inside) line.style.textAlign ||= side;
  }
  for (const el of all('[dir]')) el.removeAttribute('dir');

  // ---------- tables ----------
  for (const table of all('table')) {
    const cells = [...table.querySelectorAll(':scope > * > tr > *')];
    // One around others, or with a single cell, is only there to put things in their place.
    if (table.querySelector('table') || cells.length < 2) table.replaceWith(...cells.map((cell) => turn(cell, 'div')));
  }
  // Their words are bold anyway.
  for (const el of all('th strong, th b')) open(el);

  // ---------- lists ----------
  for (const el of all('ul > ul, ul > ol, ol > ul, ol > ol')) el.previousElementSibling?.append(el);
  for (const list of all('ol') as HTMLOListElement[]) {
    let into = list;
    let next = 0;
    for (const item of [...list.children]) {
      const value = Number(item.getAttribute('value')) || next || list.start;
      if (!next) list.start = value;
      // A number out of order means that another list starts there.
      else if (value !== next) {
        const more = make('ol') as HTMLOListElement;
        more.start = value;
        into.after(more);
        into = more;
      }
      if (into !== list) into.append(item);
      next = value + 1;
    }
  }
  for (const box of all('input')) {
    const line = box.closest<HTMLElement>('ul > li, ol > li') ?? box.closest<HTMLElement>(LINES);
    const ticked = box.hasAttribute('checked');
    if (!line || 'task' in line.dataset || !leads(line, box)) {
      box.replaceWith(ticked ? '☑' : '☐');
      continue;
    }
    box.remove();
    const item = line.localName === 'li' ? line : make('li');
    if (item !== line) {
      const last = line.previousElementSibling;
      if (last?.matches(TASKS)) last.append(item);
      else {
        const list = make('ul', item);
        list.dataset.type = 'taskList';
        line.before(list);
      }
      item.append(line);
    }
    item.append(make('div', ...item.childNodes));
    Object.assign(item.dataset, { task: '', type: 'taskItem', checked: String(ticked) });
  }
  // A list of check boxes holds nothing else, so a mixed one becomes several.
  for (const list of new Set(all('[data-task]').map((item) => item.parentElement!))) {
    let into: HTMLElement | undefined;
    for (const item of [...list.children] as HTMLElement[]) {
      const task = 'task' in item.dataset;
      if (task !== into?.matches(TASKS)) {
        into = make(task ? 'ul' : list.localName);
        if (task) into.dataset.type = 'taskList';
        list.before(into);
      }
      into!.append(item);
    }
    list.remove();
  }

  // ---------- pictures ----------
  let missing = 0;
  for (const img of all('img')) {
    // Some pages fetch a picture only once you get there, and have its address somewhere else until then.
    const from = [img.dataset.src, img.getAttribute('src')].find((src) => src && /^(https?:|data:image\/|new:)/i.test(src));
    delete img.dataset.src;
    if (from) img.setAttribute('src', from);
    else img.remove(), missing++;
  }
  // Here a picture stands on its own, between two paragraphs.
  for (const img of all(`:is(${LINES}) img`)) {
    const line = img.closest(LINES)!;
    const rest = page.createRange();
    rest.setStartAfter(img);
    rest.setEndAfter(line.lastChild!);
    const under = line.cloneNode() as Element;
    under.append(rest.extractContents());
    line.after(img, under);
  }
  for (const line of all(LINES)) if (!line.textContent.trim() && !line.querySelector('[data-tex]')) line.remove();
  for (const figure of all('figure')) {
    if (figure.querySelectorAll('img').length !== 1) turn(figure, 'div');
    else if (!figure.querySelector('figcaption')) figure.append(make('figcaption'));
  }
  // In Word the line under a picture is a paragraph of its own.
  for (const line of all('p.caption')) {
    const img = line.previousElementSibling;
    if (!img?.matches('img')) continue;
    const figure = make('figure');
    img.before(figure);
    figure.append(img, turn(line, 'figcaption'));
  }

  // ---------- the title, and the headings under it ----------
  const ones = all('h1');
  const top = root.querySelector('h1.title') ?? (ones.length === 1 && leads(root, ones[0]) ? ones[0] : undefined);
  const title = top?.textContent.replace(/\s+/g, ' ').trim() || page.title.trim() || name;
  top?.remove();
  const heads = all(HEADS);
  const biggest = heads.map((el) => el.localName).sort()[0];
  for (const el of heads) turn(el, el.localName === biggest ? 'h2' : 'h3');

  const doc = Reader.fromSchema(rules).parse(root);
  // Rows can be too short.
  const whole = fixTables(EditorState.create({ doc }))?.doc ?? doc;
  return {
    title,
    body: whole.toJSON(),
    behind: [
      ...(page.querySelector('meta[name="generator"][content="Zuno Docs"]') ? [] : ['The looks of the page']),
      ...(menus ? ['Menus, buttons and forms'] : []),
      ...(missing ? [`${count(missing, 'picture')}. ${missing === 1 ? 'It wasn’t' : 'They weren’t'} inside the file`] : []),
      ...(drawings ? [count(drawings, 'drawing')] : []),
      ...(plays ? [`${count(plays, 'video')} or other part${plays === 1 ? '' : 's'} that play${plays === 1 ? 's' : ''}`] : []),
    ],
  };
}
