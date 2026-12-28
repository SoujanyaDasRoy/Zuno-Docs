import type { Hue } from './types.ts';

export type Person = {
  name: string;
  initials: string;
  hue: Hue;
  /** A small picture, written out as text. Without one, the initials show. */
  picture?: string;
};

/** You, in every document this browser keeps. Real accounts arrive with the server. */
export const me = 'asha';

/** The first letters of the first and the last name. */
export const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1)! : ''].map((word) => ([...word][0] ?? '').toUpperCase()).join('');
};

/** Made-up people for the sample workspace. Real ones arrive with accounts. */
export const others: Record<string, Person> = {
  meera: { name: 'Meera Shah', initials: 'MS', hue: 'violet' },
  tomas: { name: 'Tomas Lind', initials: 'TL', hue: 'orange' },
  guest: { name: 'Guest', initials: '', hue: 'grey' },
};
