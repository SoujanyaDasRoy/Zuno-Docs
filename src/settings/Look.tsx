import { Yes } from '../ui/bits.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { changeLook, sizes, useLook, type Mode } from '../ui/look.ts';
import { Segmented } from '../ui/Segmented.tsx';

const modes: { mode: Mode; name: string; icon: IconName; see: ('light' | 'dark')[] }[] = [
  { mode: 'light', name: 'Light', icon: 'sun', see: ['light'] },
  { mode: 'dark', name: 'Dark', icon: 'moon', see: ['dark'] },
  { mode: 'auto', name: 'Automatic', icon: 'laptop', see: ['light', 'dark'] },
];

export function Look() {
  const { mode: now, size, strong } = useLook();
  return (
    <div className="set whole">
      <fieldset className="modes">
        <legend className="said-only">Light or dark</legend>
        {modes.map(({ mode, name, icon, see }) => (
          <label key={mode} className="mode">
            <input type="radio" name="mode" checked={mode === now} onChange={(e) => changeLook({ mode }, e.target.closest('.mode')!)} />
            <span className="see">
              {see.map((theme) => (
                <Peek key={theme} theme={theme} />
              ))}
            </span>
            <b>
              <Icon name={icon} />
              <span>
                {name} {mode === 'auto' && <span className="mut">Same as this device</span>}
              </span>
            </b>
            <Yes />
          </label>
        ))}
      </fieldset>
      <div className="look2">
        <div className="field">
          <h2>
            Text size <span className="mut">{sizes[size]}</span>
          </h2>
          <Segmented
            label="Text size"
            className="aa"
            value={String(size)}
            onPick={(next) => changeLook({ size: Number(next) })}
            options={sizes.map((name, i) => ({ value: String(i), name, text: <span className={`a${i}`}>A</span> }))}
          />
          <small>In your documents and everywhere in Zuno. Printed pages keep their own size.</small>
        </div>
        <figure className="show graph c-violet" aria-label="How it reads">
          <div className="slip read">
            <b className="h">Night reading room</b>
            <p>The library closes at six, just when most people finish work. This keeps one room open until midnight.</p>
          </div>
        </figure>
        <label className="pair">
          <span className="grow">
            <b>High contrast</b>
            <small>Clearer words, stronger lines, no patterns.</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={strong}
            onChange={(e) => changeLook({ strong: e.target.checked })}
          />
        </label>
      </div>
    </div>
  );
}

/** A small drawing of Zuno. Its colours come from the theme it stands in. */
const Peek = ({ theme }: { theme: 'light' | 'dark' }) => (
  <svg className={`peek ${theme}`} viewBox="0 0 330 186" aria-hidden="true">
    <rect className="p-side" width="330" height="186" />
    <rect className="p-lime" x="12" y="12" width="17" height="17" rx="5" />
    <rect className="p-ink" x="35" y="18" width="36" height="5" rx="2.5" />
    <rect className="p-box" x="12" y="37" width="66" height="14" rx="4.5" />
    <rect className="p-pick" x="10" y="59" width="70" height="15" rx="4.5" />
    {[34, 26, 38, 30, 22].map((width, i) => (
      <g key={i}>
        <rect className={`p-hue c-${['blue', 'orange', 'violet', 'pink', 'yellow'][i]}`} x="15" y={82 + i * 15} width="8" height="8" rx="2.5" />
        <rect className="p-word" x="28" y={84 + i * 15} width={width} height="4" rx="2" />
      </g>
    ))}
    <rect className="p-page" x="88" y="8" width="234" height="170" rx="9" />
    <rect className="p-strip" x="88.5" y="24" width="233" height="28" />
    <rect className="p-lime" x="88.5" y="50.5" width="233" height="2" />
    <rect className="p-box" x="230" y="30" width="38" height="15" rx="4.5" />
    <rect className="p-box" x="274" y="30" width="38" height="15" rx="4.5" />
    {['blue', 'orange', 'green'].map((hue, i) => {
      const x = 98 + i * 74;
      return (
        <g key={hue} className={`c-${hue}`}>
          <rect className="p-mat" x={x} y="66" width="66" height="54" rx="8" />
          <g transform={`rotate(${[-2, 1.7, -1][i]} ${x + 33} 96)`}>
            <rect className="p-hue" x={x + 10} y="73" width="22" height="9" rx="3" />
            <rect className="p-sheet" x={x + 9} y="80" width="48" height="52" rx="4" />
            <rect className="p-ink" x={x + 15} y="87" width="26" height="4.5" rx="2" />
            <rect className="p-word" x={x + 15} y="96" width="34" height="3" rx="1.5" />
            <rect className="p-word" x={x + 15} y="102" width="28" height="3" rx="1.5" />
          </g>
        </g>
      );
    })}
    <rect className="p-under" x="98" y="132" width="214" height="34" rx="7" />
    {[44, 36, 40].map((width, i) => (
      <rect key={i} className="p-word" x={102 + i * 74} y="140" width={width} height="4" rx="2" />
    ))}
  </svg>
);
