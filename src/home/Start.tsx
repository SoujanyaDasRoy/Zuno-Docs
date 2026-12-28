import { useState, type FormEvent } from 'react';
import { to } from '../library/links.ts';
import type { Doc } from '../library/types.ts';
import { choose } from '../ui/choose.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Modal } from '../ui/Modal.tsx';

export type StartProps = {
  onNew: (from?: Partial<Doc>) => void;
  onOpen: (files: File[], folder: string | null) => void;
  onMarkdown: (text: string, folder: string | null) => void;
};
type Props = StartProps & { folder: string | null; phone: boolean };

const Face = ({ icon, text, hue }: { icon: IconName; text: string; hue: string }) => (
  <>
    <span className={`tile c-${hue}`}>
      <Icon name={icon} size={18} />
    </span>
    <span>{text}</span>
  </>
);

/** Four ways to start a document. */
export function Start({ onNew, onOpen, onMarkdown, folder, phone }: Props) {
  const [pasting, setPasting] = useState(false);

  const paste = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get('markdown'));
    setPasting(false);
    if (text.trim()) onMarkdown(text, folder);
  };

  return (
    <div className="new">
      <button type="button" className="make" onClick={() => onNew({ folder })}>
        <Face icon="file-plus" text="Blank document" hue="lime" />
      </button>
      <a className="make" href={to.templates}>
        <Face icon="layout-template" text="From a template" hue="violet" />
      </a>
      <button
        type="button"
        className="make"
        title="Word, web pages, Markdown or plain text. Any other file goes on a card"
        onClick={() => choose((files) => onOpen(files, folder))}
      >
        <Face icon="file-up" text="Open a file" hue="blue" />
      </button>
      <button type="button" className="make" onClick={() => setPasting(true)}>
        <Face icon="code-xml" text="From Markdown" hue="orange" />
      </button>
      <Modal open={pasting} onClose={() => setPasting(false)} label="Start from Markdown" className="dlg paste" sheet={phone}>
        <form onSubmit={paste}>
          <h2>Start from Markdown</h2>
          <p className="mut dlg-t">Paste it here. A first line that starts with # becomes the title.</p>
          <textarea
            name="markdown"
            aria-label="Markdown"
            placeholder={'# Title\n\nFirst paragraph'}
            spellCheck={false}
            dir="auto"
            autoFocus
          />
          <div className="row dlg-b">
            <button type="button" className="btn outline" onClick={() => setPasting(false)}>
              Cancel
            </button>
            <button type="submit" className="btn primary">
              Make a document
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
