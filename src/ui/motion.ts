/** How things move in Zuno, in one place. Springs for things that travel, short fades for the rest. */
export const spring = { type: 'spring', stiffness: 520, damping: 42 } as const;
/** For small playful parts only: a star, a tag, a tile. */
export const bouncy = { type: 'spring', stiffness: 460, damping: 17 } as const;
export const quick = { duration: 0.14, ease: 'easeOut' } as const;

export const pop = {
  initial: { opacity: 0, y: -4, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.985, transition: { duration: 0.1 } },
  transition: quick,
} as const;

/** Leaving is quicker than arriving, so nobody waits for something they closed. */
export const rise = {
  initial: { y: '100%' },
  animate: { y: 0 },
  exit: { y: '100%', transition: { duration: 0.18, ease: 'easeIn' } },
  transition: spring,
} as const;
