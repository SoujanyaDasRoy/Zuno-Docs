import { getTextBetween, getTextSerializersFromSchema } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import type { Comment, Reply } from '../library/types.ts';

/** What people say about a document. In a thread, the moment something was said (`at`) tells it apart from the rest. */

const thread = (all: Comment[], id: string, how: (c: Comment) => Comment | null) => all.flatMap((c) => (c.id === id ? (how(c) ?? []) : c));

export const answer = (all: Comment[], id: string, reply: Reply) => thread(all, id, (c) => ({ ...c, replies: [...c.replies, reply] }));

export const reword = (all: Comment[], id: string, at: number, text: string) =>
  thread(all, id, (c) =>
    c.at === at
      ? { ...c, text, changed: true }
      : { ...c, replies: c.replies.map((r) => (r.at === at ? { ...r, text, changed: true } : r)) },
  );

/** A comment that others answered leaves a note in its place, so their answers still make sense. */
export const remove = (all: Comment[], id: string, at: number) =>
  thread(all, id, (c) => {
    const left = c.at === at ? { ...c, text: '', gone: true } : { ...c, replies: c.replies.filter((r) => r.at !== at) };
    return left.gone && !left.replies.length ? null : left;
  });

/** Undoes `remove`. `old` is the thread from before it. Whatever was said since stays. */
export function bringBack(all: Comment[], old: Comment, at: number) {
  if (!all.some((c) => c.id === old.id)) return [...all, old];
  return thread(all, old.id, (c) => {
    const { text, changed } = old;
    if (c.at === at) return { ...c, text, changed, gone: undefined };
    return { ...c, replies: [...c.replies, old.replies.find((r) => r.at === at)!].sort((a, b) => a.at - b.at) };
  });
}

/** Without `by`, the thread is open again. */
export const resolve = (all: Comment[], id: string, by?: string) =>
  thread(all, id, ({ resolved, ...c }) => (by ? { ...c, resolved: by } : c));

/** The words each comment is about. Words that were deleted since aren't in it. */
export function wordsOf(doc: Node) {
  const places = new Map<string, { from: number; to: number }>();
  doc.descendants((node, pos) => {
    for (const mark of node.marks) {
      if (mark.type.name === 'comment') places.set(mark.attrs.id, { from: places.get(mark.attrs.id)?.from ?? pos, to: pos + node.nodeSize });
    }
  });
  const options = { blockSeparator: ' ', textSerializers: getTextSerializersFromSchema(doc.type.schema) };
  return new Map([...places].map(([id, place]) => [id, getTextBetween(doc, place, options)]));
}
