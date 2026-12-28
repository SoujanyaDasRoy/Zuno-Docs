import { shared } from './shared.ts';

/**
 * Every keyboard shortcut, and the keys you gave it. Keys are written like "Mod-Shift-k": Mod is Ctrl, or ⌘ on a Mac.
 * Screens ask `pressed` which shortcut a key press means, so a change here works everywhere at once.
 */
type Shortcut = {
  id: string;
  name: string;
  keys: string;
  /** What it does, to finish the sentence "Ctrl B already …" */
  does: string;
};

export const mac = /Mac|iP(hone|ad)/.test(globalThis.navigator?.userAgent ?? '');

const list = (rows: [id: string, name: string, keys: string, does: string][]): Shortcut[] =>
  rows.map(([id, name, keys, does]) => ({ id, name, keys, does }));

/** In the order of the Keyboard page in Settings. */
export const groups = {
  Anywhere: list([
    ['search', 'Search', 'Mod-k', 'opens the search'],
    ['new', 'New document', '', 'starts a new document'],
    ['sidebar', 'Show or hide the sidebar', '', 'shows or hides the sidebar'],
    ['theme', 'Light or dark', '', 'switches between light and dark'],
  ]),
  Words: list([
    ['bold', 'Bold', 'Mod-b', 'makes words bold'],
    ['italic', 'Italic', 'Mod-i', 'makes words italic'],
    ['underline', 'Underline', 'Mod-u', 'underlines words'],
    ['strike', 'Strikethrough', 'Mod-Shift-s', 'strikes words through'],
    ['highlight', 'Highlight', 'Mod-Shift-h', 'highlights words'],
    ['code', 'Code', 'Mod-e', 'shows words as code'],
    ['link', 'Link', 'Mod-Shift-k', 'links words to an address'],
  ]),
  Blocks: list([
    ['text', 'Text', 'Mod-Alt-0', 'makes plain text'],
    ['heading', 'Heading', 'Mod-Alt-2', 'makes a heading'],
    ['small', 'Small heading', 'Mod-Alt-3', 'makes a small heading'],
    ['tasks', 'Checklist', 'Mod-Shift-9', 'makes a checklist'],
    ['bullets', 'Bulleted list', 'Mod-Shift-8', 'makes a bulleted list'],
    ['steps', 'Numbered list', 'Mod-Shift-7', 'makes a numbered list'],
    ['quote', 'Quote', 'Mod-Shift-b', 'makes a quote'],
    ['up', 'Move a block up', 'Alt-ArrowUp', 'moves a block up'],
    ['down', 'Move a block down', 'Alt-ArrowDown', 'moves a block down'],
  ]),
  Changes: list([
    ['undo', 'Undo', 'Mod-z', 'undoes a change'],
    ['redo', 'Redo', mac ? 'Mod-Shift-z' : 'Mod-y', 'brings a change back'],
  ]),
};
const all = Object.values(groups).flat();
const anywhere = new Set(groups.Anywhere.map((s) => s.id));

const read = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem('zuno.keys')!) ?? {};
  } catch {
    return {};
  }
};
/** Only what you changed. An empty text means no keys. */
const yours = shared(read());
globalThis.addEventListener?.('storage', (e) => e.key === 'zuno.keys' && yours.set(read()));
const keep = (next: Record<string, string>) => {
  yours.set(next);
  try {
    localStorage.setItem('zuno.keys', JSON.stringify(next));
  } catch {
    // Storage is blocked. The new keys still work for this visit.
  }
};

/** Follow this in a component that shows keys. */
export const useKeys = yours.use;
export const keysOf = (id: string) => yours.get()[id] ?? all.find((s) => s.id === id)!.keys;
/** The shortcut that has these keys now. */
export const ownerOf = (keys: string) => (keys ? all.find((s) => keysOf(s.id) === keys) : undefined);

/** Gives a shortcut new keys. Whatever had them before is left without. */
export function setKeys(id: string, keys: string) {
  const before = ownerOf(keys);
  keep({ ...yours.get(), ...(before && { [before.id]: '' }), [id]: keys });
}
export const resetKeys = () => keep({});

type Press = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'> & { getModifierState?: (key: string) => boolean };

/** Names a key press, or gives nothing when it is only typing. */
export function nameOfPress(e: Press): string | undefined {
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'Dead', 'Process', 'Unidentified'].includes(e.key)) return;
  // On many keyboards AltGr, which types letters such as @ and €, looks like Ctrl and Alt together.
  if (e.getModifierState?.('AltGraph')) return;
  const mod = mac ? e.metaKey : e.ctrlKey;
  const other = mac ? e.ctrlKey : e.metaKey;
  if (!mod && !other && !e.altKey && !/^F\d+$/.test(e.key)) return;
  // Go by the letter on the key. Where that isn't a Latin one, as in Urdu, go by the key's place. Digits always go by place: Shift turns 8 into *.
  const placed = /^(?:Key|Digit)(\w)$/.exec(e.code)?.[1].toLowerCase();
  const name = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : (placed ?? (e.key === ' ' ? 'Space' : e.key));
  return [mod && 'Mod', other && (mac ? 'Ctrl' : 'Win'), e.altKey && 'Alt', e.shiftKey && 'Shift', name].filter(Boolean).join('-');
}

/** Which shortcut a key press means, if any. */
export const pressed = (e: Press) => ownerOf(nameOfPress(e) ?? '')?.id;
export const isAnywhere = (id: string) => anywhere.has(id);
/** Keys that used to do something, until you gave that something other keys. The editor's own code still knows them, so it asks. */
export const retired = (e: Press) => {
  const keys = nameOfPress(e);
  return !!keys && !ownerOf(keys) && all.some((s) => s.keys === keys);
};

/** Keys that belong to the browser or the computer, and why they can't be used. */
export function refused(keys: string): string | undefined {
  if (/^Mod-[acvx]$/.test(keys)) return 'Those keys select, copy, cut and paste everywhere.';
  if (/^Mod-(Shift-)?[tnw]$|^Mod-(Shift-)?Tab$|^Win-|^Alt-(F4|Tab|Shift-Tab)$|^F(5|11|12)$/.test(keys)) return 'Your browser or computer keeps those keys for itself.';
}

const signs: Record<string, string> = mac
  ? { Mod: '⌘', Ctrl: '⌃', Alt: '⌥', Shift: '⇧' }
  : { Mod: 'Ctrl', Win: 'Win' };
const arrows: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
/** The keys one by one, as printed on a keyboard: ["Ctrl", "Shift", "K"] */
export const capsOf = (keys: string): string[] =>
  keys ? (keys.endsWith('--') ? [...keys.slice(0, -2).split('-'), '-'] : keys.split('-')).map((k) => signs[k] ?? arrows[k] ?? (k.length === 1 ? k.toUpperCase() : k)) : [];
/** The same as one word: "Ctrl+Shift+K" */
export const say = (keys: string) => capsOf(keys).join(mac ? '' : '+');
export const shown = (id: string) => say(keysOf(id));
/** For the note that appears when you point at a button: "Bold (Ctrl+B)" */
export const hint = (name: string, id: string) => (keysOf(id) ? `${name} (${shown(id)})` : name);
