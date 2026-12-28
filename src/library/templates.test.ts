import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doc, p } from './build.ts';
import { nameOf, rename } from './places.ts';
import { sample } from './sample.ts';
import { fromTemplate, toTemplate } from './templates.ts';
import type { Doc } from './types.ts';

const { docs, folders } = sample();
const all = { docs: new Map(docs.map((d) => [d.id, d])), folders };
const night: Doc = { ...docs.find((d) => d.id === 'night')!, from: 'file', about: 'One room, late.' };

test('a template is a copy of the document, without its place, its star and its comments', () => {
  const made = toTemplate(night, 'Evening notice', 'events') as Doc;
  assert.deepEqual(made.template, { name: 'Evening notice', into: 'events' });
  assert.deepEqual([made.title, made.folder, made.parent, made.star, made.comments, made.from], ['Evening notice', null, undefined, false, [], undefined]);
  assert.deepEqual([made.body, made.tags, made.about], [night.body, night.tags, night.about]);
});

test('a document made from a template is an ordinary one, in the folder the template says', () => {
  const template = { ...night, ...toTemplate(night, 'Evening notice', 'events'), comments: night.comments, title: 'Name of the evening' };
  const made = fromTemplate(template, all) as Doc;
  assert.deepEqual([made.template, made.folder, made.title, made.comments], [undefined, 'events', 'Name of the evening', []]);
  assert.equal(made.body, template.body);
  // Somebody deleted that folder.
  assert.equal(fromTemplate(template, { ...all, folders: [] }).folder, null);
});

test('a template has a name of its own, apart from the title in its text', () => {
  const letter: Doc = { ...night, title: 'Name of the evening', template: { name: 'Evening notice', into: null } };
  assert.equal(nameOf(letter), 'Evening notice');
  assert.deepEqual(rename(letter, 'Poster'), { template: { name: 'Poster', into: null }, title: 'Name of the evening' });
  // As long as they are the same, the title goes along.
  assert.equal(rename({ ...letter, title: 'Evening notice' }, 'Poster').title, 'Poster');
  assert.deepEqual(rename(night, 'Late room'), { title: 'Late room' });
});

test('a new browser has three templates to try', () => {
  const some = docs.filter((d) => d.template);
  assert.deepEqual(some.map(nameOf), ['Evening notice', 'Shift note', 'Grant report']);
  assert.ok(some.every((d) => folders.some((f) => f.id === d.template!.into) && d.folder === null));
  assert.deepEqual(fromTemplate({ ...some[0], body: doc(p('x')) }, all).folder, 'events');
});
