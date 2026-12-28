import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plain } from '../ui/paper.ts';
import { brief, plainHeads, roomy, sayAt } from './heads.ts';

test('a new document has its page number at the bottom, in the middle', () => {
  assert.deepEqual([sayAt(plainHeads, 'b1', 3, 5), sayAt(plainHeads, 't0', 3, 5)], ['3', '']);
});

test('words and the page number can share a place', () => {
  const heads = { ...plainHeads, words: { t0: 'Riverside Library', t2: 'For the board' }, at: 't2', look: 2, skip: true } as const;
  assert.equal(sayAt(heads, 't0', 2, 5), 'Riverside Library');
  assert.equal(sayAt(heads, 't2', 2, 5), 'For the board, 2 of 5');
  assert.equal(sayAt(heads, 't2', 1, 5), 'For the board', 'the first page can go without its number');
  assert.equal(sayAt({ ...heads, look: 1 }, 't2', 2, 5), 'For the board, Page 2');
  assert.equal(sayAt({ ...heads, at: null }, 't2', 2, 5), 'For the board');
});

test('narrow margins make room for what stands in them', () => {
  const tight = { ...plain, top: 0.2, bottom: 0.2 };
  assert.deepEqual([roomy(tight, plainHeads).top, roomy(tight, plainHeads).bottom > 0.2], [0.2, true]);
  assert.deepEqual(roomy(plain, { ...plainHeads, words: { t1: 'Top' } }), plain);
});

test('in a few words, what stands in the margins', () => {
  assert.equal(brief(plainHeads), 'Number at the bottom');
  assert.equal(brief({ ...plainHeads, at: 't2', words: { t0: 'Riverside Library' } }), 'Number at the top');
  assert.equal(brief({ ...plainHeads, at: null, words: { b0: ' ', t0: 'Riverside Library' } }), 'Riverside Library');
  assert.equal(brief({ ...plainHeads, at: null }), 'Nothing yet');
});
