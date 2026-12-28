import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, p } from './build.ts';
import { linkedFrom, linksIn } from './links.ts';
import { canGoIn, folderOf, isLive, isRightIn, pagesIn, parentOf, pathOf, together } from './places.ts';
import { sample } from './sample.ts';
import type { Doc } from './types.ts';

const { docs, folders } = sample();
const [night, budget, letter] = docs;
const map = (...all: Doc[]) => new Map(all.map((d) => [d.id, d]));
const inside = (d: Doc, parent: string): Doc => ({ ...d, parent, folder: null });

test('a page inside a document is in the folder of the outermost one', () => {
  const middle = inside(budget, night.id);
  const deep = inside(letter, budget.id);
  const all = { docs: map(night, middle, deep), folders };
  assert.equal(folderOf(deep, all)?.id, night.folder);
  assert.deepEqual(pathOf(deep, all.docs).map((d) => d.id), [night.id, budget.id]);
  assert.deepEqual(pagesIn(night.id, all.docs).map((d) => d.id), [budget.id, letter.id]);
});

test('a page whose document is gone is at the top, where everyone can find it', () => {
  const lost = inside(budget, 'gone');
  assert.equal(folderOf(lost, { docs: map(lost), folders }), undefined);
  assert.deepEqual(pathOf(lost, map(lost)), []);
  // The same for one that stayed while its document went to the Recycle Bin.
  assert.equal(parentOf(inside(budget, night.id), map({ ...night, binned: 1 })), undefined);
});

test('a folder holds what is right inside it, and the top level holds everything else that is nowhere', () => {
  const page = inside(budget, night.id);
  const all = { docs: map(night, page), folders };
  assert.equal(isRightIn(night.folder, night, all), true);
  assert.equal(isRightIn(null, night, all), false);
  // A page is inside its document, not right inside the folder or at the top.
  assert.deepEqual([isRightIn(night.folder, page, all), isRightIn(null, page, all)], [false, false]);
  // Another tab may have deleted the folder something was just put in.
  assert.equal(isRightIn(null, { ...letter, folder: 'gone' }, all), true);
  assert.equal(isRightIn(null, inside(letter, 'gone'), all), true);
});

test('two tabs can put two documents inside each other, and nothing goes round in circles', () => {
  const all = map(inside(night, budget.id), inside(budget, night.id));
  const [top, ...more] = [...all.values()].filter((d) => !parentOf(d, all));
  assert.equal(more.length, 0);
  assert.equal(pagesIn(top.id, all).length, 1);
  assert.equal(folderOf(all.get(night.id)!, { docs: all, folders }), undefined);
});

test('a document can go inside any other, but not inside itself or a page of its own', () => {
  const all = map(night, inside(budget, night.id), letter);
  assert.equal(canGoIn(night.id, budget.id, all), false);
  assert.equal(canGoIn(night.id, night.id, all), false);
  assert.equal(canGoIn(night.id, letter.id, all), true);
  assert.equal(canGoIn(budget.id, night.id, all), true);
});

test('the pages inside a document go to the Recycle Bin and come back with it', () => {
  const ids = (d: Doc, all: ReadonlyMap<string, Doc>) => together(d, all).map((x) => x.id);
  const [middle, deep] = [inside(budget, night.id), inside(letter, budget.id)];
  assert.deepEqual(ids(night, map(night, middle, deep)), [night.id, budget.id, letter.id]);
  // One that was there already stays there, and keeps its own thirty days.
  const all = map({ ...night, binned: 9 }, { ...middle, binned: 9 }, { ...deep, binned: 4 });
  assert.deepEqual(ids(all.get(night.id)!, all), [night.id, budget.id]);
  assert.deepEqual(ids(all.get(letter.id)!, all), [letter.id]);
});

test('the folder of a template is the one its documents go into', () => {
  const all = { docs: map(night), folders };
  assert.equal(folderOf({ ...letter, folder: null, template: { name: 'Letter', into: night.folder } }, all)?.id, night.folder);
  assert.equal(folderOf({ ...letter, template: { name: 'Letter', into: null } }, all), undefined);
});

test('lists leave out templates and what is in the Recycle Bin', () => {
  assert.equal(isLive(night), true);
  assert.equal(isLive({ ...night, binned: 1 }), false);
  assert.equal(isLive({ ...night, template: { name: 'Letter', into: null } }), false);
});

test('a document knows which ones link to it, with the sentence around the link', () => {
  const link = { type: 'docLink', attrs: { id: night.id } };
  const words = { type: 'text', text: 'the plan', marks: [{ type: 'link', attrs: { href: `https://zuno.test/#/doc/${night.id}` } }] };
  const a = { ...letter, body: doc(p('Hello.'), p('Every detail is in ', link, ', and we would be glad to show you.')) };
  const b = { ...budget, body: doc(p('See ', words, '.')) };
  assert.deepEqual([...linksIn(a.body)], [night.id]);
  const from = linkedFrom(night, map(night, a, b));
  assert.deepEqual(from.map((f) => f.doc.id).sort(), [budget.id, letter.id].sort());
  assert.deepEqual(from.find((f) => f.doc.id === letter.id)!.line, ['Every detail is in ', night.title, ', and we would be glad to show you.']);
  assert.deepEqual(from.find((f) => f.doc.id === budget.id)!.line, ['See ', 'the plan', '.']);
  // A link from the bin, from a template or from the document itself doesn't count.
  assert.deepEqual(linkedFrom(night, map({ ...a, binned: 1 }, { ...b, template: { name: 'Letter', into: null } }, { ...night, body: a.body })), []);
});
