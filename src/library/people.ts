import type { AuthProvider } from './auth.ts';
import type { Hue } from './types.ts';

export type Person = {
  name: string;
  initials: string;
  hue: Hue;
  /** A small picture, written out as text. Without one, the initials show. */
  picture?: string;
};

/** You, in every document this browser keeps, signed in or not. The word is older than Zuno's accounts, and saved documents have it. */
export const me = 'asha';

/** The account you signed in with, the way Google, GitHub or Discord describes it. */
export type Account = { id: string; name: string; email: string; picture?: string; provider: AuthProvider };

/** The first letters of the first and the last name. */
export const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1)! : ''].map((word) => ([...word][0] ?? '').toUpperCase()).join('');
};

/** Who you are here: what you chose in Settings, else what your account says. An empty picture means you chose your initials. */
export function youAre(account: Account | null | undefined, own: Partial<Person>): Person {
  const name = own.name ?? (account?.name || account?.email);
  return { name: name ?? 'You', initials: name ? initialsOf(name) : '', hue: own.hue ?? 'green', picture: own.picture ?? account?.picture };
}

/** Made-up people for the sample workspace. Real ones arrive with sharing. */
export const others: Record<string, Person> = {
  meera: { name: 'Meera Shah', initials: 'MS', hue: 'violet' },
  tomas: { name: 'Tomas Lind', initials: 'TL', hue: 'orange' },
  guest: { name: 'Guest', initials: '', hue: 'grey' },
};
