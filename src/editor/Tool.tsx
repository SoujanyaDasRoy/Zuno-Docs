import type { ReactNode } from 'react';
import { Icon, type IconName } from '../ui/Icon.tsx';

type Props = {
  icon?: IconName;
  label: string;
  on?: boolean;
  off?: boolean;
  onClick: () => void;
  size?: 16 | 20;
  children?: ReactNode;
};
/** A button for the text. Pressing one doesn't take the cursor out of the text. */
export const Tool = ({ icon, label, on, off, onClick, size = 16, children }: Props) => (
  <button
    type="button"
    className={children ? 'btn' : 'btn icon'}
    aria-label={label}
    title={label}
    aria-pressed={on}
    disabled={off}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
  >
    {icon && <Icon name={icon} size={size} />}
    {children}
  </button>
);
