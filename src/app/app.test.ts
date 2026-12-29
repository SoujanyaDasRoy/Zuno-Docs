import { getSchema } from '@tiptap/core';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { schema } from '../editor/schema.ts';
import { templates } from '../home/templates.ts';
import { to } from '../library/links.ts';
import { routeAt } from './route.ts';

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
  assert.deepEqual([to.assets, to.templates].map((a) => routeAt(a).name), ['assets', 'templates']);
  assert.deepEqual([to.asset('lamp'), to.versions('night'), to.compare('night')].map(routeAt), [{ name: 'asset', id: 'lamp' }, { name: 'versions', id: 'night' }, { name: 'compare', id: 'night' }]);
  for (const wrong of ['#/nowhere', '#/doc', '#/doc/a/b', '#/bin/x', '#/settings/nothing', '#here']) assert.equal(routeAt(wrong).name, 'lost', wrong);
});
