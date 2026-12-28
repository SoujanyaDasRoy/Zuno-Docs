import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { pop, quick, rise } from './motion.ts';
import { Toaster } from './Toast.tsx';

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  /** Comes up from the bottom of a phone, and can be flicked down again. */
  sheet?: boolean;
  children: ReactNode;
};

/** For the `ref` of what gets the focus when its dialog opens. React's `autoFocus` comes too early for that. Without it, the first button gets it. */
export const first = (el: HTMLElement | null) => el?.setAttribute('autofocus', '');

/** The browser's own dialog: it keeps the keyboard inside, closes on Escape and gives focus back afterwards. */
export function Modal({ open, ...box }: Props) {
  return <AnimatePresence>{open && <Box {...box} />}</AnimatePresence>;
}

function Box({ onClose, label, className = '', sheet, children }: Omit<Props, 'open'>) {
  const ref = useRef<HTMLDialogElement>(null);
  const here = useIsPresent();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (here) {
      dialog.showModal();
      return () => {
        dialog.close();
        // The browser has given the focus back by now, but React hears nothing while it takes something away. So say it once more.
        queueMicrotask(() => document.activeElement?.dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
      };
    }
    // While it slides away it stays on top, but the page under it works again. An old browser just takes it away.
    dialog.inert = true;
    dialog.popover = 'manual';
    dialog.showPopover?.();
    return () => {
      dialog.popover = null;
      dialog.inert = false;
    };
  }, [here]);

  const flick = sheet && {
    drag: 'y' as const,
    dragConstraints: { top: 0, bottom: 0 },
    dragElastic: { top: 0, bottom: 0.9 },
    onDragEnd: (_: unknown, move: { offset: { y: number }; velocity: { y: number } }) => {
      if (move.offset.y > 120 || move.velocity.y > 500) onClose();
    },
  };

  return (
    <dialog
      ref={ref}
      className={`modal ${sheet ? 'sheet' : ''}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <motion.div
        className="scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={quick}
      />
      <motion.div className={`pop ${className}`} {...(sheet ? rise : pop)} {...flick}>
        {sheet && <div className="grab" />}
        {children}
      </motion.div>
      {/* The page's own messages lie under an open dialog, out of reach. */}
      <Toaster />
    </dialog>
  );
}
