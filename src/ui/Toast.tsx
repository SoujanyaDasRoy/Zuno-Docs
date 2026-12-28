import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { spring } from './motion.ts';
import { shared } from './shared.ts';

const note = shared<{ id: number; text: string; act?: string; onAct?: () => void; stays?: boolean } | null>(null);
let count = 0;

/** A short message at the bottom, with one thing to do about it if that helps, such as Undo. */
export const toast = (text: string, act?: string, onAct?: () => void) => note.set({ id: ++count, text, act, onAct });

/** A message for something that takes a while. It comes only if it does, and stays until you call what this returns. */
export function working(text: string) {
  const id = ++count;
  const wait = setTimeout(() => note.set({ id, text, stays: true }), 400);
  return () => {
    clearTimeout(wait);
    if (note.get()?.id === id) note.set(null);
  };
}

/** For the parts of the design that don't work yet. They say so instead of doing nothing. */
export const soon = (what: string) => toast(`${what} isn’t built yet.`);

export function Toaster() {
  const now = note.use();
  useEffect(() => {
    if (!now || now.stays) return;
    const timer = setTimeout(() => note.set(null), now.act ? 9000 : 4500);
    return () => clearTimeout(timer);
  }, [now]);

  return (
    <div className="toasts" role="status">
      <AnimatePresence mode="popLayout">
        {now && (
          <motion.div
            key={now.id}
            className="toast"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={spring}
          >
            <span>{now.text}</span>
            {now.act && (
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => {
                  now.onAct?.();
                  note.set(null);
                }}
              >
                {now.act}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
