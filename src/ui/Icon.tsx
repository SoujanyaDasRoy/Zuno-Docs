import { icons } from './icons.ts';

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size = 16,
  className = '',
}: {
  name: IconName;
  size?: 12 | 14 | 16 | 18 | 20 | 22 | 24 | 28;
  className?: string;
}) {
  return (
    <svg className={`i i${size} ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
