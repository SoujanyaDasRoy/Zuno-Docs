import type { ReactNode } from 'react';
import { to } from '../library/links.ts';
import { Icon } from '../ui/Icon.tsx';
import { Scene } from '../ui/Walker.tsx';

/** For an address that leads nowhere. The page that should have been here has walked off. */
export const Lost = ({ bar, onSearch }: { bar: ReactNode; onSearch: () => void }) => (
  <>
    {bar}
    <main className="lost" tabIndex={-1}>
      <Scene hue="grey">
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
      </Scene>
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
