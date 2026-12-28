import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock } from './clock.ts';

test('a length reads like it does on a player', () => {
  assert.deepEqual([0, 9.9, 42, 724, 2892, 3723].map(clock), ['0:00', '0:09', '0:42', '12:04', '48:12', '1:02:03']);
  // Some recordings don't say how long they are.
  assert.deepEqual([NaN, Infinity].map(clock), ['0:00', '0:00']);
});
