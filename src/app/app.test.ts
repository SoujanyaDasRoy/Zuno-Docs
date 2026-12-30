import { getSchema } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { schema } from '../editor/schema.ts';
import { templates } from '../home/templates.ts';
import { to } from '../library/links.ts';
import { sample } from '../library/sample.ts';
import type { Doc } from '../library/types.ts';
import { routeAt } from './route.ts';
import { beside, untouchedPage } from './tour.ts';

test('the editor can read every template', () => {
  const words = getSchema(schema);
  for (const template of templates) words.nodeFromJSON(template.make().body).check();
});

test('every address leads to its page, and a wrong one is never taken for another', () => {
  assert.deepEqual(['', '#/', to.recents].map((a) => routeAt(a).name), ['recents', 'recents', 'recents']);
  assert.deepEqual(routeAt(to.doc('night')), { name: 'doc', id: 'night' });
  assert.deepEqual(routeAt(to.settings()), { name: 'settings', page: undefined });
  assert.deepEqual(routeAt(to.settings('keyboard')), { name: 'settings', page: 'keyboard' });
  assert.deepEqual([to.bin, to.starred, to.folders, to.sidebar].map((a) => routeAt(a).name), ['bin', 'starred', 'folders', 'sidebar']);
  assert.deepEqual([to.assets, to.templates, to.inbox].map((a) => routeAt(a).name), ['assets', 'templates', 'inbox']);
  assert.deepEqual([to.asset('lamp'), to.versions('night'), to.compare('night')].map(routeAt), [{ name: 'asset', id: 'lamp' }, { name: 'versions', id: 'night' }, { name: 'compare', id: 'night' }]);
  for (const wrong of ['#/nowhere', '#/doc', '#/doc/a/b', '#/bin/x', '#/settings/nothing', '#here']) assert.equal(routeAt(wrong).name, 'lost', wrong);
});

test('the tour’s card never lies on what it points at, and always fits in the window', () => {
  const card = { width: 356, height: 330 };
  const lies = (at: Parameters<typeof beside>[0], room: { width: number; height: number }) => {
    const { x, y } = beside(at, card, room);
    assert.ok(x >= 12 && y >= 12 && x + card.width <= room.width - 12 && y + card.height <= room.height - 12, JSON.stringify({ at, x, y }));
    return x < at.x + at.width && x + card.width > at.x && y < at.y + at.height && y + card.height > at.y;
  };
  const [desk, phone] = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
  assert.equal(lies({ x: 200, y: 60, width: 44, height: 44 }, desk), false);
  assert.equal(lies({ x: 1300, y: 860, width: 100, height: 30 }, desk), false);
  assert.equal(lies({ x: 8, y: 100, width: 374, height: 50 }, phone), false);
  assert.equal(lies({ x: 165, y: 770, width: 60, height: 60 }, phone), false);
  // Nothing fits next to something as big as the window. It still stays inside.
  assert.equal(lies({ x: 0, y: 0, width: 1440, height: 900 }, desk), true);
});

test('only a page nobody wrote in goes away with the tour', () => {
  const page: Doc = { ...sample().docs[0], title: '', body: { type: 'doc', content: [{ type: 'paragraph' }] }, comments: [], created: 5, edited: 5 };
  assert.equal(untouchedPage(page), true);
  assert.equal(untouchedPage({ ...page, title: 'Mine' }), false);
  assert.equal(untouchedPage({ ...page, edited: page.created + 1 }), false);
  assert.equal(untouchedPage({ ...page, body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }] } }), false);
  assert.equal(untouchedPage({ ...page, body: { type: 'doc', content: [{ type: 'paragraph' }, { type: 'figure' }] } }), false);
});
