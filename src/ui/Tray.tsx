import { motion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useLift } from './hooks.ts';
import { Icon, type IconName } from './Icon.tsx';
import { spring } from './motion.ts';

type Props = {
  label: string;
  onClose: () => void;
  className?: string;
  /** What stands at the top instead of the label. */
  head?: ReactNode;
  /** What you are changing. It stays in view above the panel. Or it brings that into view itself. */
  about?: () => Element | null | undefined | void;
  children: ReactNode;
};

/** A button for a thumb, with its icon above its name. */
export const Big = ({ icon, text, red, off, onClick }: { icon: IconName; text: string; red?: boolean; off?: boolean; onClick: () => void }) => (
  <button type="button" className={red ? 'slab red' : 'slab'} disabled={off} onClick={onClick}>
    <Icon name={icon} size={20} />
    {text}
  </button>
);

/** A panel at the bottom of a phone. The page above it stays bright and gets smaller, so you can watch it change. */
export function Tray({ label, onClose, className = '', head, about, children }: Props) {
  const lift = useLift();
  const box = useRef<HTMLElement>(null);
  const latest = useRef(about);
  latest.current = about;
  // Keeps what the panel is about in sight, also when the panel grows.
  useEffect(() => {
    const sized = new ResizeObserver(() => void latest.current?.()?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    sized.observe(box.current!);
    return () => sized.disconnect();
  }, [lift]);
  return (
    <motion.section
      ref={box}
      className={`pop tray ${className}`}
      role="dialog"
      aria-label={label}
      style={{ marginBottom: lift }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', opacity: 0, transition: { duration: 0.16 } }}
      transition={spring}
    >
      <header>
        {head ? <div className="named">{head}</div> : <h2>{label}</h2>}
        <button type="button" className="btn ghost icon" aria-label="Close" onClick={onClose}>
          <Icon name="x" size={20} />
        </button>
      </header>
      {children}
    </motion.section>
  );
}
