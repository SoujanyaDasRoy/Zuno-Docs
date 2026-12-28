import type { ReactNode } from 'react';
import { to } from '../library/links.ts';
import { Icon } from '../ui/Icon.tsx';

/** For an address that leads nowhere. The page that should have been here has walked off. */
export const Lost = ({ bar, onSearch }: { bar: ReactNode; onSearch: () => void }) => (
  <>
    {bar}
    <main className="lost" tabIndex={-1}>
      <div className="walk" aria-hidden="true">
        <div className="graph c-grey" />
        <svg className="c-grey" viewBox="0 0 520 300">
          <g transform="rotate(-4 165 160)">
            <path className="w-tab" d="M112 76V61a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9v15z" />
            <text x="131" y="71">
              ?
            </text>
            <rect className="w-gone" x="100" y="77" width="132" height="158" rx="12" />
          </g>
          {[
            [262, 244],
            [290, 254],
            [318, 245],
            [346, 255],
          ].map(([x, y]) => (
            <ellipse key={x} className="w-step" cx={x} cy={y} rx="8" ry="4.5" />
          ))}
          <path className="w-leg" d="M412 204l-13 24-17 5" />
          <path className="w-shoe" d="M385 224l-3 16c-1 5-7 5-8 1l-3-10c-1-5 3-7 7-7z" />
          <path className="w-leg" d="M446 206l12 22v18" />
          <path className="w-shoe" d="M450 243h14c10 0 17 5 17 12h-31c-3 0-4-2-4-4v-4c0-2 2-4 4-4z" />
          <g transform="rotate(8 430 130)">
            <path className="w-sheet" d="M374 44h76l32 32v124a10 10 0 0 1-10 10h-98a10 10 0 0 1-10-10V54a10 10 0 0 1 10-10z" />
            <path className="w-fold" d="M450 44v24a8 8 0 0 0 8 8h24z" />
            <rect className="w-ink" x="382" y="84" width="62" height="10" rx="5" />
            {[80, 72, 78, 46].map((width, i) => (
              <rect key={i} className="w-line" x="382" y={108 + i * 15} width={width} height="6" rx="3" />
            ))}
          </g>
        </svg>
      </div>
      <h1 className="h">There’s nothing at this address</h1>
      <p>The link is wrong, or what was here has been deleted for good.</p>
      <div className="row">
        <a className="btn primary" href={to.recents}>
          <Icon name="clock" />
          Go to Recents
        </a>
        <button type="button" className="btn outline" onClick={onSearch}>
          <Icon name="search" />
          Search
        </button>
        <a className="btn outline" href={to.bin}>
          <Icon name="trash-2" />
          Look in the bin
        </a>
      </div>
    </main>
  </>
);
