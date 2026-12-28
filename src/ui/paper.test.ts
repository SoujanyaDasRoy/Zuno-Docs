import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fit, plain, readCm, ROOM, spanOf } from './paper.ts';

test('a sheet on its side is as wide as it was high', () => {
  assert.deepEqual(spanOf(plain), [21, 29.7]);
  assert.deepEqual(spanOf({ ...plain, side: true }), [29.7, 21]);
});

test('margins always leave room to write', () => {
  assert.deepEqual(fit(plain), plain);
  const small = fit({ size: 'A5', side: false, top: 6, right: 9, bottom: 6, left: 3 });
  assert.ok(Math.abs(14.8 - small.left - small.right - ROOM) < 0.001);
  assert.ok(Math.abs(small.right / small.left - 3) < 0.001, 'one side is still three times the other');
  assert.deepEqual([small.top, small.bottom], [6, 6]);
});

test('a margin can be typed with a comma or a point', () => {
  assert.deepEqual(['2,5', ' 3 cm', '.8', '-1', '', 'wide'].map(readCm), [2.5, 3, 0.8, 0, null, null]);
});
