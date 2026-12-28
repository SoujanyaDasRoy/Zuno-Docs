import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { by, madeBy } from '../library/activity.ts';
import { useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf, nameOf, parentOf } from '../library/places.ts';
import { langOf, sizesOf } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { date, day, time } from '../library/when.ts';
import { Given } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { quick } from '../ui/motion.ts';
import { shows } from './figure.ts';
import { Tags } from './Top.tsx';

type Props = {
  doc: Doc;
  phone: boolean;
  /** Facts of your own, which work the same for files. */
  facts: ReactNode;
  onSay: (about: string) => void;
  onClose: () => void;
};

/** What is known about a document: yours, to change, and what Zuno fills in. */
export function About({ doc, phone, facts, onSay, onClose }: Props) {
  const folder = useLibrary((l) => (doc.template ? 'Templates' : folderOf(doc, l)?.name));
  const host = useLibrary((l) => parentOf(doc, l.docs));
  const { words, characters } = useMemo(() => sizesOf(doc.body), [doc.body]);
  return (
    <>
      <header>
        <h2>Document details</h2>
        <button type="button" className="btn ghost icon" aria-label="Close the details" title="Close" onClick={onClose}>
          <Icon name="x" size={phone ? 20 : 16} />
        </button>
      </header>
      <fieldset disabled={!!doc.binned}>
        <label className="fld">
          <span>Description</span>
          <textarea dir="auto" value={doc.about ?? ''} onChange={(e) => onSay(e.target.value)} />
        </label>
        {/* On a phone they are right under the title. */}
        {!phone && (
          <div className="fld">
            <span>Tags</span>
            <div className="hung">
              <Tags doc={doc} add="Add" />
            </div>
          </div>
        )}
        {facts}
      </fieldset>
      <Given
        title="Filled in by Zuno"
        rows={[
          ['Folder', folder ?? 'Not inside a folder'],
          [
            'Inside',
            host && (
              <a href={to.doc(host.id)} dir="auto" lang={langOf(nameOf(host))}>
                {nameOf(host)}
              </a>
            ),
          ],
          ['Made', `${date(doc.created)}, ${by(madeBy(doc))}`],
          ['Last edited', `${day(doc.edited).replace(/^./, (c) => c.toUpperCase())}, ${time(doc.edited)}, ${by(doc.by)}`],
          ['Words', words.toLocaleString()],
          ['Characters', characters.toLocaleString()],
          ['Files', shows(doc.body)],
          ['Kept in', 'This browser'],
        ]}
      />
    </>
  );
}

/** The same beside the text on a computer, or over it in a narrow window. */
export function AboutSide(props: Props) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const before = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    // Back to the button that opened it, unless you are somewhere else by then.
    return () => {
      if (el.contains(document.activeElement)) before?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <motion.aside
      ref={ref}
      className="side-r"
      aria-label="Document details"
      tabIndex={-1}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={quick}
      onKeyDown={(e) => e.key === 'Escape' && props.onClose()}
    >
      <About {...props} />
    </motion.aside>
  );
}
