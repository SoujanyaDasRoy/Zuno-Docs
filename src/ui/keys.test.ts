import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capsOf, groups, keysOf, nameOfPress, ownerOf, pressed, refused, resetKeys, retired, setKeys } from './keys.ts';

const press = (key: string, code: string, held = '') => ({
  key,
  code,
  ctrlKey: held.includes('c'),
  altKey: held.includes('a'),
  shiftKey: held.includes('s'),
  metaKey: held.includes('m'),
});

test('a key press gets the same name on every keyboard', () => {
  assert.equal(nameOfPress(press('b', 'KeyB', 'c')), 'Mod-b');
  assert.equal(nameOfPress(press('K', 'KeyK', 'cs')), 'Mod-Shift-k');
  // Shift turns 8 into * on one keyboard and ( on another.
  assert.equal(nameOfPress(press('*', 'Digit8', 'cs')), 'Mod-Shift-8');
  assert.equal(nameOfPress(press('(', 'Digit8', 'cs')), 'Mod-Shift-8');
  // An Urdu keyboard has no Latin letters. A French one has A where others have Q.
  assert.equal(nameOfPress(press('ب', 'KeyB', 'c')), 'Mod-b');
  assert.equal(nameOfPress(press('a', 'KeyQ', 'c')), 'Mod-a');
  assert.equal(nameOfPress(press('ArrowUp', 'ArrowUp', 'a')), 'Alt-ArrowUp');
  assert.equal(nameOfPress(press('F2', 'F2')), 'F2');
});

test('typing is never taken for a shortcut', () => {
  assert.equal(nameOfPress(press('b', 'KeyB')), undefined);
  assert.equal(nameOfPress(press('B', 'KeyB', 's')), undefined);
  assert.equal(nameOfPress(press('Shift', 'ShiftLeft', 's')), undefined);
  assert.equal(nameOfPress({ ...press('€', 'KeyE', 'ca'), getModifierState: (k) => k === 'AltGraph' }), undefined);
});

test('no two shortcuts start with the same keys, and none has keys the browser needs', () => {
  const keys = Object.values(groups).flat().map((s) => s.keys).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(keys.filter(refused), []);
  assert.ok(refused('Mod-c') && refused('Mod-w') && !refused('Mod-Shift-c'));
});

test('new keys take over at once, and the old ones stop', () => {
  setKeys('highlight', 'Mod-b');
  assert.equal(pressed(press('b', 'KeyB', 'c')), 'highlight');
  assert.equal(keysOf('bold'), '');
  // Ctrl Shift H no longer highlights, though the editor's own code still thinks so.
  assert.equal(ownerOf('Mod-Shift-h'), undefined);
  assert.ok(retired(press('H', 'KeyH', 'cs')));
  resetKeys();
  assert.equal(pressed(press('b', 'KeyB', 'c')), 'bold');
  assert.ok(!retired(press('H', 'KeyH', 'cs')));
});

test('keys are shown the way they are printed', () => {
  assert.deepEqual(capsOf('Mod-Shift-k'), ['Ctrl', 'Shift', 'K']);
  assert.deepEqual(capsOf('Alt-ArrowUp'), ['Alt', '↑']);
  assert.deepEqual(capsOf('Mod--'), ['Ctrl', '-']);
  assert.deepEqual(capsOf(''), []);
});
