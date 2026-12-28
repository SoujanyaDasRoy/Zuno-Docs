import { motion, type HTMLMotionProps } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { pop } from './motion.ts';

type Props = HTMLMotionProps<'div'> & {
  /** Where to appear: a place on the screen, asked for again whenever the page scrolls. */
  at: () => DOMRect | null | undefined;
  side?: 'below' | 'above';
  align?: 'start' | 'end' | 'center';
};

const EDGE = 8;
const GAP = 6;

/** Floats beside a place on the page. It lives in the browser's top layer, so nothing can cut it off. */
export function Popup({ at, side = 'below', align = 'start', className = '', ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useRef(() => {});
  place.current = () => {
    const el = ref.current;
    const a = at();
    if (!a || !el) return;
    // The page under it can be enlarged. What floats over the page keeps its size.
    el.style.zoom = `${1 / (el.parentElement!.currentCSSZoom ?? 1)}`;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const fitsAbove = a.top - GAP - h > EDGE;
    const fitsBelow = a.bottom + GAP + h < innerHeight - EDGE;
    const above = side === 'above' ? fitsAbove : !fitsBelow && fitsAbove;
    const x = align === 'end' ? a.right - w : align === 'center' ? a.left + (a.width - w) / 2 : a.left;
    const y = above ? a.top - GAP - h : Math.min(a.bottom + GAP, innerHeight - EDGE - h);
    el.style.left = `${Math.max(EDGE, Math.min(x, innerWidth - EDGE - w))}px`;
    el.style.top = `${Math.max(EDGE, y)}px`;
  };

  useLayoutEffect(() => {
    const el = ref.current!;
    const again = () => place.current();
    el.showPopover();
    const resized = new ResizeObserver(again);
    resized.observe(el);
    addEventListener('scroll', again, true);
    addEventListener('resize', again);
    return () => {
      if (el.matches(':popover-open')) el.hidePopover();
      resized.disconnect();
      removeEventListener('scroll', again, true);
      removeEventListener('resize', again);
    };
  }, []);
  useLayoutEffect(() => place.current());

  return <motion.div ref={ref} popover="manual" className={`pop float ${className}`} {...pop} {...rest} />;
}
