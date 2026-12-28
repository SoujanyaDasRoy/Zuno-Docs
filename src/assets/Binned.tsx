import { AnimatePresence } from 'motion/react';
import { kindOf, type Asset } from '../library/files.ts';
import { useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { langOf } from '../library/text.ts';
import { daysLeft, KEPT_DAYS } from '../library/when.ts';
import { Left } from '../ui/bits.tsx';
import { fileKinds } from '../ui/FileArt.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Card } from './Card.tsx';
import './assets.css';

/** The files in the Recycle Bin, under the documents that are there. */
export function Binned({ phone, onPutBack }: { phone: boolean; onPutBack: (file: Asset) => void }) {
  const files = useLibrary((l) => l.files);
  const gone = [...files.values()].filter((f) => f.binned).sort((a, b) => b.binned! - a.binned!);
  if (!gone.length) return null;
  const left = (file: Asset) => <Left days={daysLeft(file.binned!)} of={KEPT_DAYS} />;
  const back = (file: Asset) => (
    <button
      type="button"
      className={`btn icon ${phone ? 'ghost' : 'outline sm'}`}
      aria-label={`Put ${file.name} back`}
      title="Put it back"
      onClick={() => onPutBack(file)}
    >
      <Icon name="rotate-ccw" size={phone ? 20 : 16} />
    </button>
  );
  if (phone)
    return (
      <>
        <h2 className="ph-l">Files</h2>
        {gone.map((file, i) => (
          <div key={file.id} className={`pr c-${fileKinds[kindOf(file)].hue}`}>
            <a href={to.asset(file.id)}>
              <span className="tile" style={{ rotate: i % 2 ? '4deg' : '-5deg' }}>
                <span className="mat" />
                <Icon name={fileKinds[kindOf(file)].icon} size={20} />
              </span>
              <span className="grow">
                <b className="cut" dir="auto" lang={langOf(file.name)}>
                  {file.name}
                </b>
                <small className="cut">{left(file)}</small>
              </span>
            </a>
            {back(file)}
          </div>
        ))}
      </>
    );
  return (
    <>
      <h2 className="h of-bin">Files</h2>
      <div className="docs few">
        <AnimatePresence mode="popLayout" initial={false}>
          {gone.map((file) => (
            <Card key={file.id} file={file} line={left(file)} more={back(file)} />
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
