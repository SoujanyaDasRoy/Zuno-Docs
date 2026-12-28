/** Paper: its sizes, and the margins people pick most. Everything is in centimetres. */

export const sizes = { A3: [29.7, 42], A4: [21, 29.7], A5: [14.8, 21], Letter: [21.59, 27.94], Legal: [21.59, 35.56] } as const;
export type Paper = { size: keyof typeof sizes; side: boolean; top: number; right: number; bottom: number; left: number };
export const plain: Paper = { size: 'A4', side: false, top: 2.5, right: 2.5, bottom: 2.5, left: 2.5 };
export const margins = { narrow: 1.3, normal: 2.5, wide: 4 };

/** One centimetre on the screen. A browser counts 96 dots to the inch. */
export const CM = 96 / 2.54;
/** Text is never squeezed into less than this. */
export const ROOM = 4.2;

/** How wide and how high a sheet is, the way it lies. */
export const spanOf = ({ size, side }: Paper): [width: number, height: number] => {
  const [width, height] = sizes[size];
  return side ? [height, width] : [width, height];
};

/** Makes margins smaller where they would leave no room to write. */
export function fit(paper: Paper): Paper {
  const [width, height] = spanOf(paper);
  const share = (a: number, b: number, span: number) => {
    const most = Math.min(1, (span - ROOM) / (a + b));
    return [a * most, b * most];
  };
  const [left, right] = share(paper.left, paper.right, width);
  const [top, bottom] = share(paper.top, paper.bottom, height);
  return { ...paper, top, right, bottom, left };
}

/** Reads a margin someone typed, with a comma or a point. Gives nothing when it isn't a number. */
export function readCm(typed: string): number | null {
  const cm = parseFloat(typed.replace(',', '.'));
  return Number.isNaN(cm) ? null : Math.max(0, cm);
}
