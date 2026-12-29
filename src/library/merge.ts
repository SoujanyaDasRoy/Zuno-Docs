import type { Doc } from './types.ts';

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Where both sides changed one of these, the later change wins. No one's words are in them. */
const small = new Set(['opened', 'edited', 'by', 'view', 'star', 'paper', 'back', 'rev']);

/**
 * Joins two changed versions of a document when that is safe: when no part of it was changed in both.
 * `base` is the version both started from. Returns nothing when both versions have to be kept.
 */
export function merge(base: Doc, mine: Doc, theirs: Doc): Doc | undefined {
  const joined: Record<string, unknown> = { ...theirs };
  const [b, m, t] = [base, mine, theirs] as unknown as Record<string, unknown>[];
  for (const key of new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)])) {
    if (same(m[key], b[key]) || same(m[key], t[key])) continue;
    if (same(t[key], b[key])) joined[key] = m[key];
    else if (!small.has(key)) return undefined;
    else if (mine.edited >= theirs.edited) joined[key] = m[key];
  }
  return { ...(joined as Doc), rev: theirs.rev };
}
