import { me, others } from './people.ts';
import { sample } from './sample.ts';
import type { Doc } from './types.ts';
import { ago } from './when.ts';

export const who = (id: string) => (id === me ? 'You' : (others[id]?.name.split(' ')[0] ?? 'Someone'));
/** The same after other words: "Made by you" */
export const by = (id: string) => `by ${id === me ? 'you' : who(id)}`;

/** Who made a document. Where it doesn't say, it is one of the examples or your own. */
export const madeBy = (doc: Doc) => doc.author ?? sample().docs.find((d) => d.id === doc.id)?.author ?? me;

/** The last thing that happened to a document: "You opened it yesterday" */
export const lastDone = (doc: Doc) =>
  doc.opened > doc.edited ? `You opened it ${ago(doc.opened)}` : `${who(doc.by)} edited it ${ago(doc.edited)}`;
