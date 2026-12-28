import type { Heads, Spot } from '../library/types.ts';
import type { Paper } from '../ui/paper.ts';

/** What stands in the margins at the top and bottom of every page: up to six short texts, and the page number. */

export const plainHeads: Heads = { words: {}, at: 'b1', look: 0, skip: false };
export const spots = { top: ['t0', 't1', 't2'], bottom: ['b0', 'b1', 'b2'] } as const;

/** The page number, the way it was chosen to look. */
export const numberAt = ({ at, look, skip }: Heads, spot: Spot, page: number, of: number) =>
  at !== spot || (skip && page === 1) ? '' : [`${page}`, `Page ${page}`, `${page} of ${of}`][look];

/** Everything that stands in one place of a page. */
export const sayAt = (heads: Heads, spot: Spot, page: number, of: number) =>
  [heads.words[spot]?.trim(), numberAt(heads, spot, page, of)].filter(Boolean).join(', ');

/** What stands in the margins, in a few words. */
export const brief = ({ at, words }: Heads) =>
  at ? `Number at the ${at[0] === 't' ? 'top' : 'bottom'}` : (Object.values(words).find((some) => some.trim())?.trim() ?? 'Nothing yet');

/** The least a margin needs, in centimetres, to hold a line of its own. */
const LINE = 1.1;
/** Makes a narrow margin wider when something stands in it, so the text never runs into it. */
export const roomy = (paper: Paper, heads: Heads): Paper => {
  const used = (row: readonly Spot[]) => row.some((spot) => heads.at === spot || heads.words[spot]?.trim());
  return {
    ...paper,
    top: used(spots.top) ? Math.max(paper.top, LINE) : paper.top,
    bottom: used(spots.bottom) ? Math.max(paper.bottom, LINE) : paper.bottom,
  };
};
