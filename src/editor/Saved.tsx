import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import type { Doc } from '../library/types.ts';
import { ago } from '../library/when.ts';
import { Icon } from '../ui/Icon.tsx';
import { Modal } from '../ui/Modal.tsx';
import { Popup } from '../ui/Popup.tsx';

type Props = { doc: Doc; phone: boolean; onDownload: () => void };

/** Whether the document is saved. Press it to see where, since when, and what still waits. */
export function Saved({ doc, phone, onDownload }: Props) {
  const stuck = useLibrary((l) => l.stuck.has(doc.id));
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    button.current?.focus();
    setOpen(false);
  };
  const panel = (
    <Panel
      doc={doc}
      stuck={stuck}
      onDownload={() => {
        close();
        onDownload();
      }}
    />
  );
  return (
    <>
      <button
        ref={button}
        type="button"
        className={`btn ghost sm state ${stuck ? 'bad' : ''}`}
        title="Where this document is kept"
        aria-haspopup="dialog"
        aria-expanded={open}
        // Without this, pressing the button again would first close the panel and then open it once more.
        onPointerDown={(e) => open && e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <Icon name={stuck ? 'triangle-alert' : 'circle-check'} size={phone ? 14 : 16} />
        <span role="status">{stuck ? 'Not saved' : 'Saved'}</span>
      </button>
      {phone ? (
        <Modal open={open} onClose={close} label="Where this document is kept" className="saved-p" sheet>
          {panel}
        </Modal>
      ) : (
        <AnimatePresence>
          {open && (
            <Popup
              at={() => button.current?.getBoundingClientRect()}
              align="end"
              className="saved-p"
              role="dialog"
              aria-label="Where this document is kept"
              onKeyDown={(e) => {
                if (e.key !== 'Escape') return;
                e.stopPropagation();
                close();
              }}
              onBlur={(e: FocusEvent<HTMLElement>) => {
                const next = e.relatedTarget;
                if (!e.currentTarget.contains(next) && next !== button.current) setOpen(false);
              }}
            >
              {panel}
            </Popup>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

function Panel({ doc, stuck, onDownload }: { doc: Doc; stuck: boolean; onDownload: () => void }) {
  const shelves = useLibrary((l) => l.stuck.has('shelves'));
  const full = useLibrary((l) => l.full);
  const ref = useRef<HTMLDivElement>(null);
  // So Tab goes on from here, and a press elsewhere closes it.
  useEffect(() => ref.current!.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} tabIndex={-1}>
      <h2 className="h">{stuck ? 'Not saved yet' : 'Saved in this browser'}</h2>
      <dl className="facts">
        <div>
          <dt>Kept in</dt>
          <dd>This browser, on this device. Nowhere else.</dd>
        </div>
        <div>
          <dt>Last change</dt>
          <dd>{ago(doc.edited)}</dd>
        </div>
        <div>
          <dt>Still waiting</dt>
          <dd>
            {stuck || shelves
              ? `${[stuck && 'what you wrote last', shelves && 'your folders, tags or files'].filter(Boolean).join(', and ')}. ${full ? 'This browser is out of room.' : 'Zuno keeps trying.'}`
              : 'Nothing'}
          </dd>
        </div>
      </dl>
      <p className="heed">
        <Icon name="triangle-alert" size={18} />
        <span>Clearing this browser’s data deletes your documents.</span>
      </p>
      <div className="row">
        <button type="button" className="btn outline" onClick={onDownload}>
          <Icon name="download" />
          Download a copy
        </button>
        <a className="btn ghost" href={to.settings('data')}>
          Your data
        </a>
      </div>
    </div>
  );
}
