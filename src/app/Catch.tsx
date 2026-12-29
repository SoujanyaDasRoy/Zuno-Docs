import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { count } from '../library/text.ts';
import { Disc, Paper, Parcel } from '../ui/FileArt.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { quick } from '../ui/motion.ts';

type Props = {
  /** What happens to files you let go here: they open as documents, or they go to Assets. Without it, nothing does. */
  way?: 'open' | 'add';
  onDrop: (files: File[]) => void;
};

/** While you drag files over Zuno, this says what will happen to them. Without it, the browser would leave Zuno to show the file. */
export function Catch({ way, onDrop }: Props) {
  const [many, setMany] = useState(0);
  const latest = useRef({ way, onDrop });
  latest.current = { way, onDrop };

  useEffect(() => {
    // The text of a document takes files itself, and puts them where you let go.
    const ours = (e: DragEvent) => !e.defaultPrevented && !!e.dataTransfer?.types.includes('Files');
    const taking = () => !!latest.current.way && !document.querySelector('dialog[open]');
    const over = (e: DragEvent) => {
      if (!ours(e)) return setMany(0);
      e.preventDefault();
      e.dataTransfer!.dropEffect = taking() ? 'copy' : 'none';
      // Browsers don't tell their names until you let go. Some don't even tell how many there are.
      if (taking()) setMany([...e.dataTransfer!.items].filter((item) => item.kind === 'file').length || 1);
    };
    const out = (e: DragEvent) => !e.relatedTarget && setMany(0);
    const drop = (e: DragEvent) => {
      setMany(0);
      if (!ours(e)) return;
      e.preventDefault();
      const files = [...e.dataTransfer!.files];
      if (files.length && taking()) latest.current.onDrop(files);
    };
    addEventListener('dragover', over);
    addEventListener('dragleave', out);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragover', over);
      removeEventListener('dragleave', out);
      removeEventListener('drop', drop);
    };
  }, []);

  return (
    <AnimatePresence>
      {many > 0 && way && (
        <motion.div className="catch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={quick}>
          <h2 className="h">
            Let go to {way} {count(many, 'file')}
          </h2>
          <div className="goes-2">
            {way === 'open' ? (
              <>
                <Goes hue="blue" title="You can write in these" text="Word, web pages, Markdown and plain text each become a document.">
                  <Leaf at={[-192, 84, -10]} hue="green" icon="globe" say="Web page" title="Story hour" />
                  <Leaf at={[66, 84, 10]} hue="violet" icon="code-xml" say="Markdown" title="# Plan" />
                  <Leaf at={[-20, 62, 3]} hue="orange" icon="file-text" say="Text" title="Notes" />
                  <Leaf at={[-106, 62, -4]} hue="blue" icon="file-type" say="Word" title="Letter" />
                </Goes>
                <Goes hue="yellow" title="These stay just as they are" text="PDF, sound, video and anything else go on a card in a new document.">
                  <Pile />
                </Goes>
              </>
            ) : (
              <Goes hue="violet" title="They stay just as they are" text="Zuno keeps them in this browser, ready to use in any document.">
                <Pile />
              </Goes>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const Goes = ({ hue, title, text, children }: { hue: string; title: string; text: string; children: React.ReactNode }) => (
  <div className="goes">
    <span className={`graph c-${hue}`} aria-hidden="true">
      {children}
    </span>
    <b>{title}</b>
    <p>{text}</p>
  </div>
);

type Place = [x: number, y: number, turned: number];
const put = ([x, y, turned]: Place) => ({ '--x': `${x}px`, '--y': `${y}px`, '--r': `${turned}deg` }) as CSSProperties;
export const Leaf = ({ at, hue, icon, say, title }: { at: Place; hue: string; icon: IconName; say: string; title: string }) => (
  <span className={`c-${hue}`} style={put(at)}>
    <Paper icon={icon} say={say}>
      <b>{title}</b>
    </Paper>
  </span>
);
const Pile = () => (
  <>
    <Leaf at={[56, 58, 7]} hue="orange" icon="file-text" say="PDF" title="Heating" />
    <span className="lies c-pink" style={put([26, 24, -7])}>
      <span className="reel">
        <span className="still" />
        <span className="go-p">
          <Icon name="play" />
        </span>
      </span>
    </span>
    <span className="lies c-violet" style={put([52, 116, 4])}>
      <Disc>
        <b>Board meeting</b>
      </Disc>
    </span>
    <span className="lies c-grey" style={put([182, 138, -5])}>
      <Parcel />
    </span>
  </>
);
