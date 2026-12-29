import type { ReactNode } from 'react';
import { saveAgain, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { count } from '../library/text.ts';
import { Icon } from '../ui/Icon.tsx';
import { toast } from '../ui/Toast.tsx';
import { downloadAll } from './actions.ts';

/** A line above every page for as long as something is wrong with saving. */
export function Notice() {
  const stuck = useLibrary((l) => l.stuck.size > 0);
  const full = useLibrary((l) => l.full);
  const cleared = useLibrary((l) => l.cleared);
  if (cleared)
    return (
      <Line text="This browser’s data was cleared, so your documents are only in this open page now.">
        <button type="button" className="btn primary sm" onClick={() => void keepAgain()}>
          Keep them here again
        </button>
        <Download />
      </Line>
    );
  if (!stuck) return null;
  return (
    <Line
      text={
        full
          ? 'This browser is out of room, so your last changes aren’t saved. Leave this page open while you make some.'
          : 'Zuno can’t save right now. It keeps trying. Leave this page open, or download a copy to be safe.'
      }
    >
      {full && (
        <a className="btn primary sm" href={to.settings('data')}>
          Make room
        </a>
      )}
      <Download />
    </Line>
  );
}

const Line = ({ text, children }: { text: string; children: ReactNode }) => (
  <div className="heed wrong" role="alert">
    <Icon name="triangle-alert" size={18} />
    <span>{text}</span>
    <div className="row">{children}</div>
  </div>
);

const Download = () => (
  <button type="button" className="btn outline sm" onClick={() => void downloadAll()}>
    Download everything
  </button>
);

async function keepAgain() {
  try {
    const lost = await saveAgain();
    toast(
      lost
        ? `Your documents are kept here again. ${count(lost, 'file')} can’t be read any more, and your old versions are gone.`
        : 'Your documents and files are kept here again. Your old versions are gone.',
    );
  } catch (error) {
    console.error(error);
    toast('Zuno couldn’t save them here. Download everything instead.');
  }
}
