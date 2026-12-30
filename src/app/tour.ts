import type { Doc } from '../library/types.ts';

/** A place on the screen, in pixels. */
export type Spot = { x: number; y: number; width: number; height: number };
type Size = { width: number; height: number };

/** Where the tour's card goes: next to what it points at, and always inside the window. */
export function beside(at: Spot, card: Size, room: Size) {
  const [gap, edge] = [18, 12];
  const right = room.width - card.width - edge;
  const bottom = room.height - card.height - edge;
  const within = (n: number, most: number) => Math.max(edge, Math.min(n, most));

  if (at.x + at.width + gap <= right) return { x: at.x + at.width + gap, y: within(at.y, bottom) };
  if (at.x - gap - card.width >= edge) return { x: at.x - gap - card.width, y: within(at.y, bottom) };
  if (at.y + at.height + gap <= bottom) return { x: within(at.x, right), y: at.y + at.height + gap };
  if (at.y - gap - card.height >= edge) return { x: within(at.x, right), y: at.y - gap - card.height };
  // It is too big to stand next to.
  return { x: within(right, right), y: within(bottom, bottom) };
}

/** Whether nobody ever wrote in a document, so the page the tour made can go again without losing anything. */
export const untouchedPage = ({ title, body, edited, created, comments }: Doc) =>
  edited === created && !title && !comments.length && body.content?.length === 1 && body.content[0].type === 'paragraph' && !body.content[0].content;
