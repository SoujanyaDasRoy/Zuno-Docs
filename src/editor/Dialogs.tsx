import type { Editor } from '@tiptap/core';
import { useRef, useState } from 'react';
import { nameOf } from '../library/library.ts';
import { hand, fileName, takeOne } from '../library/takeout.ts';
import { count } from '../library/text.ts';
import type { Doc, Heads } from '../library/types.ts';
import { useLate } from '../ui/hooks.ts';
import { Modal } from '../ui/Modal.tsx';
import { fit, plain, type Paper } from '../ui/paper.ts';
import { PaperBox } from '../ui/PaperBox.tsx';
import { brief } from './heads.ts';

type Props = { doc: Doc; open: boolean; onClose: () => void; phone: boolean };

export async function download(doc: Doc) {
  const { file, end } = await takeOne(doc, (await import('./markdown.ts')).toMarkdown);
  hand(file, `${fileName(nameOf(doc))}.${end}`);
}

/** The document as Markdown, to read and to write in. The part that understands Markdown loads when someone first opens this. */
export function MarkdownDialog({ open, onClose, phone, ...props }: Props & { editor: Editor; onTitle: (title: string) => void }) {
  const Markdown = useLate(open, () => import('./Markdown.tsx'), onClose);
  const leave = useRef(onClose);
  if (!Markdown) leave.current = onClose;
  return (
    <Modal open={open} onClose={() => leave.current()} label="This document as Markdown" className={`md ${phone ? 'ph' : ''}`}>
      {Markdown && <Markdown {...props} phone={phone} leave={leave} onClose={onClose} />}
    </Modal>
  );
}

/** Downloading it as a file. What makes the files loads when someone first opens this. */
export function DownloadDialog({ open, onClose, phone, ...props }: Props & { onPrint: (name: string) => void }) {
  const Download = useLate(open, () => import('./Download.tsx'), onClose);
  return (
    <Modal open={open && !!Download} onClose={onClose} label="Download" className="dl" sheet={phone}>
      {Download && <Download {...props} phone={phone} onClose={onClose} />}
    </Modal>
  );
}

/** Paper and margins, for this document only. */
export function PageSetup({ doc, open, onClose, phone, onUse }: Props & { onUse: (paper: Paper) => void }) {
  return (
    <Modal open={open} onClose={onClose} label="Page setup" className="dlg setup" sheet={phone}>
      <Setup paper={doc.paper ?? plain} phone={phone} onUse={onUse} onClose={onClose} />
    </Modal>
  );
}

type SetupProps = { paper: Paper; phone: boolean; onUse: (paper: Paper) => void; onClose: () => void };
function Setup({ paper, phone, onUse, onClose }: SetupProps) {
  const [now, setNow] = useState(paper);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onUse(fit(now));
        onClose();
      }}
    >
      <h2>Page setup</h2>
      <PaperBox paper={now} onChange={setNow} />
      <div className="row dlg-b">
        <span className="mut">For this document only{phone && '. Margins are in centimetres.'}</span>
        <button type="button" className="btn outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          Use this
        </button>
      </div>
    </form>
  );
}

type ToolsProps = {
  paper: Paper;
  heads: Heads;
  pages: number;
  onSetup: () => void;
  onHeads: () => void;
  /** Left out when there is no cursor to say where. */
  onBreak?: () => void;
  onPrint: () => void;
};
/** What a phone can do with the pages. Each button is a small drawing of what it does. */
export function PageTools({ paper, heads, pages, onSetup, onHeads, onBreak, onPrint }: ToolsProps) {
  const tools = [
    { kind: 'setup', name: 'Page setup', about: `${paper.size}, ${paper.side ? 'sideways' : 'upright'}`, pick: onSetup },
    { kind: 'heads', name: 'Header and footer', about: brief(heads), pick: onHeads },
    { kind: 'break', name: 'Page break', about: onBreak ? 'Start a new page here' : 'Tap a page first', pick: onBreak },
    { kind: 'print', name: 'Print or PDF', about: count(pages, 'page'), pick: onPrint },
  ];
  return (
    <>
      <h2>Page tools</h2>
      <div className="four">
        {tools.map(({ kind, name, about, pick }) => (
          <button key={kind} type="button" disabled={!pick} onClick={pick}>
            <span className={`graph c-blue for-${kind}`} aria-hidden="true">
              <i />
              {kind === 'break' && <i />}
            </span>
            <b>{name}</b>
            <small className="cut">{about}</small>
          </button>
        ))}
      </div>
    </>
  );
}

