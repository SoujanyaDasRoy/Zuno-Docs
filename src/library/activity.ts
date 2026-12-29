import { me, others } from './people.ts';
import { sample } from './sample.ts';
import type { Doc } from './types.ts';
import { ago } from './when.ts';

export const who = (id: string) => (id === me ? 'You' : (others[id]?.name.split(' ')[0] ?? 'Someone'));
/** The same after other words: "Made by you" */
export const by = (id: string) => `by ${id === me ? 'you' : who(id)}`;

/** Who made a document. Where it doesn't say, it is one of the examples or your own. */
export const madeBy = (doc: Doc) => doc.author ?? sample().docs.find((d) => d.id === doc.id)?.author ?? me;

/** The last thing that happened to a document. */
export function lastDeed({ opened, edited, by, back = 0, comments }: Doc) {
  const talk = comments.flatMap((c) => [c, ...c.replies]).reduce((a, b) => (b.at > a.at ? b : a), { at: 0, by: me });
  // A comment is saved with its document a moment later, and that is no edit of its own.
  const wrote = edited - talk.at < 2000 ? { at: talk.at, say: `${who(talk.by)} commented on it` } : { at: edited, say: `${who(by)} edited it` };
  return [wrote, { at: opened, say: 'You opened it' }, { at: back, say: 'You put it back' }].reduce((a, b) => (b.at > a.at ? b : a));
}

/** The same in words: "You opened it yesterday" */
export const lastDone = (doc: Doc) => `${lastDeed(doc).say} ${ago(lastDeed(doc).at)}`;
