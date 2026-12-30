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

/** Zuno's Z. */
export const Zed = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
    <path d="M2.5 2.5h13v3.1L7.4 12.7h8.1v2.8h-13v-3.1l8.1-7.1H2.5z" />
  </svg>
);
