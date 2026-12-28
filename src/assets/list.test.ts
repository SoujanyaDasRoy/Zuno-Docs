import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Asset } from '../library/files.ts';
import { beside, listed, view } from './list.ts';

const file = (id: string, size: number, added: number, binned?: number): Asset => ({ id, name: id, file: new Blob(['x'.repeat(size)]), added, binned });
const files = new Map([file('b.pdf', 5, 1), file('a10.png', 9, 2), file('a9.png', 1, 3), file('gone.png', 1, 4, 5)].map((f) => [f.id, f]));
const names = (change: Partial<ReturnType<typeof view.get>>) => listed(files, new Map(), { ...view.get(), ...change }).map((f) => f.id);

test('files are listed in the order you choose, without the ones in the Recycle Bin', () => {
  assert.deepEqual(names({}), ['a9.png', 'a10.png', 'b.pdf']);
  assert.deepEqual(names({ order: 'old' }), ['b.pdf', 'a10.png', 'a9.png']);
  assert.deepEqual(names({ order: 'name' }), ['a9.png', 'a10.png', 'b.pdf']);
  assert.deepEqual(names({ order: 'big' }), ['a10.png', 'b.pdf', 'a9.png']);
  assert.deepEqual(names({ query: 'png', filter: { kind: 'picture' } }), ['a9.png', 'a10.png']);
});

test('the arrows beside a file go through the same list, and stop at its ends', () => {
  const all = listed(files, new Map());
  assert.deepEqual(beside(all, 'a10.png').map((f) => f?.id), ['a9.png', 'b.pdf']);
  assert.deepEqual(beside(all, 'a9.png').map((f) => f?.id), [undefined, 'a10.png']);
  // It is not in the list, because what you look for changed or it is in the bin.
  assert.deepEqual(beside(all, 'gone.png'), [undefined, undefined]);
});
