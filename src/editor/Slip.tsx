import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { to } from '../library/links.ts';
import { langOf } from '../library/text.ts';
import { ago } from '../library/when.ts';
import { KindMark } from '../ui/FileArt.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { spring } from '../ui/motion.ts';
import { Tray } from '../ui/Tray.tsx';
import { lines, slips, type Slip } from './open.ts';

/** What came along from a Word file or a web page, and what stayed behind. */

export const shutSlip = (id: string) => {
  const { [id]: _, ...rest } = slips.get();
  slips.set(rest);
};

const Named = ({ slip }: { slip: Slip }) => (
  <>
    <KindMark kind={slip.as === 'word' ? 'word' : 'other'} icon={slip.as === 'web' ? 'globe' : undefined} big />
    <span className="grow">
      <b className="cut" dir="auto" lang={langOf(slip.name)}>
        {slip.name}
      </b>
      <small>Opened {ago(slip.at)}</small>
    </span>
  </>
);

const Rows = ({ icon, className, all }: { icon: IconName; className: string; all: string[] }) => (
  <ul className={className}>
    {all.map((line) => (
      <li key={line}>
        <Icon name={icon} />
        <span>{line}</span>
      </li>
    ))}
  </ul>
);
const Told = ({ slip, short }: { slip: Slip; short?: boolean }) => (
  <>
    <h3>Came along</h3>
    <Rows icon="check" className="yes-l" all={lines(slip.came, short)} />
    {slip.behind.length > 0 && (
      <>
        <h3>Stayed behind</h3>
        <Rows icon="minus" className="no-l" all={slip.behind} />
      </>
    )}
    <p>
      The {slip.as === 'word' ? 'Word file' : 'web page'} is safe in <a href={to.asset(slip.file)}>Assets</a>, just as it was.
    </p>
  </>
);

/** On a computer it is a till receipt beside the text. */
export function Receipt({ id, slip }: { id: string; slip: Slip }) {
  return (
    <motion.aside
      className="notes slip-r"
      aria-label="What came along"
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14, rotate: 2 }}
      transition={spring}
    >
      <div>
        <header>
          <Named slip={slip} />
          <button type="button" className="btn ghost sm icon" aria-label="Close" title="Close" onClick={() => shutSlip(id)}>
            <Icon name="x" />
          </button>
        </header>
        <Told slip={slip} />
      </div>
    </motion.aside>
  );
}

/** On a phone it comes up from the bottom, and makes way once you write. */
export function SlipTray({ id, slip, near }: { id: string; slip?: Slip; near: boolean }) {
  useEffect(() => {
    if (near && slip) shutSlip(id);
  }, [near]);
  return (
    <AnimatePresence>
      {slip && (
        <Tray key="slip" label="What came along" className="slip-p" head={<Named slip={slip} />} onClose={() => shutSlip(id)}>
          <Told slip={slip} short />
        </Tray>
      )}
    </AnimatePresence>
  );
}
