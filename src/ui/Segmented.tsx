import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import { spring } from './motion.ts';

type Option<T> = {
  value: T;
  text?: ReactNode;
  /** What to call it when it shows no words. */
  name?: string;
  icon?: IconName;
};

/** A few choices side by side. The highlight slides to the one you pick. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onPick,
  className = '',
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onPick: (value: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          aria-label={o.name}
          title={o.name}
          onClick={() => onPick(o.value)}
        >
          {o.value === value && <motion.span layoutId={id} className="seg-on" transition={spring} />}
          {o.icon && <Icon name={o.icon} />}
          {o.text && <span>{o.text}</span>}
        </button>
      ))}
    </div>
  );
}
