import { useId, useState, type CSSProperties } from 'react';
import { Yes } from './bits.tsx';
import { fit, margins, readCm, sizes, spanOf, type Paper } from './paper.ts';
import { Segmented } from './Segmented.tsx';

const short = (cm: number) => String(Math.round(cm * 10) / 10);
const edges = ['top', 'right', 'bottom', 'left'] as const;
type Preset = keyof typeof margins;

/** Chooses a sheet of paper, the way it lies and its margins, with the sheet itself drawn beside them. */
export function PaperBox({ paper, onChange }: { paper: Paper; onChange: (paper: Paper) => void }) {
  const id = useId();
  const [width, height] = spanOf(paper);
  const real = fit(paper);
  const change = (some: Partial<Paper>) => onChange({ ...paper, ...some });
  const preset = (Object.keys(margins) as Preset[]).find((name) => edges.every((edge) => paper[edge] === margins[name]));
  return (
    <div className="paperbox">
      <div>
        <fieldset>
          <legend>
            Paper <span className="mut">in centimetres</span>
          </legend>
          <div className="sizes">
            {(Object.keys(sizes) as Paper['size'][]).map((name) => {
              const [w, h] = sizes[name];
              return (
                <label key={name}>
                  <input type="radio" name={id} checked={name === paper.size} onChange={() => change({ size: name })} />
                  <span className="leafy" style={{ width: w * 2, height: h * 2 }} />
                  <b>{name}</b>
                  <span>
                    {short(w)} × {short(h)}
                  </span>
                  {name === paper.size && <Yes />}
                </label>
              );
            })}
          </div>
        </fieldset>
        <h3>Direction</h3>
        <Segmented
          label="Direction"
          value={paper.side ? 'side' : 'up'}
          onPick={(way) => change({ side: way === 'side' })}
          options={[
            { value: 'up', text: 'Upright', icon: 'upright' },
            { value: 'side', text: 'Sideways', icon: 'sideways' },
          ]}
        />
        <h3>Margins</h3>
        <Segmented<Preset | ''>
          label="Margins"
          value={preset ?? ''}
          onPick={(name) => name && change(Object.fromEntries(edges.map((edge) => [edge, margins[name]])))}
          options={[
            { value: 'narrow', text: 'Narrow' },
            { value: 'normal', text: 'Normal' },
            { value: 'wide', text: 'Wide' },
          ]}
        />
      </div>
      <div className="try graph c-blue">
        <div
          className="one"
          style={{ '--w': width, '--h': height, '--t': real.top, '--r': real.right, '--b': real.bottom, '--l': real.left } as CSSProperties}
        />
        {edges.map((edge) => (
          <Margin key={edge} edge={edge} cm={paper[edge]} onType={(cm) => change({ [edge]: cm })} onDone={() => onChange(real)} />
        ))}
      </div>
    </div>
  );
}

/** One margin, to type in. What you type stays as you wrote it until you leave the box. */
function Margin({ edge, cm, onType, onDone }: { edge: string; cm: number; onType: (cm: number) => void; onDone: () => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className={`at-${edge}`}>
      <input
        aria-label={`${edge[0].toUpperCase()}${edge.slice(1)} margin in centimetres`}
        inputMode="decimal"
        value={typed ?? short(cm)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setTyped(e.target.value);
          const read = readCm(e.target.value);
          if (read !== null) onType(read);
        }}
        onBlur={() => {
          setTyped(null);
          onDone();
        }}
      />
      cm
    </label>
  );
}
