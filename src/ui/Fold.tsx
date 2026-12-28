import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Opens and closes smoothly, to whatever height its contents need. */
export const Fold = ({ open, className = '', children }: { open: boolean; className?: string; children: ReactNode }) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        className="fold"
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.3, 0.7, 0.2, 1] }}
      >
        <div className={className}>{children}</div>
      </motion.div>
    )}
  </AnimatePresence>
);
