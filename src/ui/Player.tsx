import type { CSSProperties } from 'react';
import { clock } from './clock.ts';
import { Icon } from './Icon.tsx';
import type { Player } from './player.ts';

/** The parts of a player for sound. Each screen puts them where they fit. */

export const PlayButton = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
  <button type="button" className="playb" aria-label={on ? 'Pause' : 'Play'} title={on ? 'Pause' : 'Play'} onClick={onClick}>
    <Icon name={on ? 'pause' : 'play'} />
  </button>
);

/** Where you are in the recording. Drag it to go somewhere else. */
export const Track = ({ at, long, seek }: Player) => {
  const end = Number.isFinite(long) ? long : at;
  return (
    <input
      type="range"
      className="track"
      aria-label="Where you are in the recording"
      aria-valuetext={`${clock(at)} of ${clock(end)}`}
      min={0}
      max={end || 1}
      step="any"
      value={at}
      style={{ '--at': `${end ? (at / end) * 100 : 0}%` } as CSSProperties}
      onChange={(e) => seek(Number(e.target.value))}
    />
  );
};

export const Speed = ({ speed, hurry }: Player) => (
  <button type="button" className="btn ghost sm num" aria-label={`Speed, ${speed}×`} title="Speed" onClick={hurry}>
    {speed}×
  </button>
);
