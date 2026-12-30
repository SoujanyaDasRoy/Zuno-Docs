import type { ReactNode } from 'react';

/** A sheet of paper with legs. It walks away from wrong addresses, stands at the door, and shows people around. */
export const Walker = () => (
  <g className="walker">
    <g className="w-l">
      <path className="w-leg" d="M412 204l-13 24-17 5" />
      <path className="w-shoe" d="M385 224l-3 16c-1 5-7 5-8 1l-3-10c-1-5 3-7 7-7z" />
    </g>
    <g className="w-r">
      <path className="w-leg" d="M446 206l12 22v18" />
      <path className="w-shoe" d="M450 243h14c10 0 17 5 17 12h-31c-3 0-4-2-4-4v-4c0-2 2-4 4-4z" />
    </g>
    <g transform="rotate(8 430 130)">
      <path className="w-sheet" d="M374 44h76l32 32v124a10 10 0 0 1-10 10h-98a10 10 0 0 1-10-10V54a10 10 0 0 1 10-10z" />
      <path className="w-fold" d="M450 44v24a8 8 0 0 0 8 8h24z" />
      <rect className="w-ink" x="382" y="84" width="62" height="10" rx="5" />
      {[80, 72, 78, 46].map((width, i) => (
        <rect key={i} className="w-line" x="382" y={108 + i * 15} width={width} height="6" rx="3" />
      ))}
    </g>
  </g>
);

/** A small scene over a page with nothing on it: the walking sheet, and what it stands at. */
export const Scene = ({ hue, children }: { hue: string; children: ReactNode }) => (
  <div className="walk" aria-hidden="true">
    <div className={`graph c-${hue}`} />
    <svg className={`c-${hue}`} viewBox="0 0 520 300">
      {children}
      <Walker />
    </svg>
  </div>
);
