import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import { useRef, useState } from 'react';
import { nameOf, restore, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf } from '../library/places.ts';
import type { Doc } from '../library/types.ts';
import { stays } from '../library/when.ts';
import { Icon } from '../ui/Icon.tsx';
import { first } from '../ui/Modal.tsx';
import { Popup } from '../ui/Popup.tsx';
import { FileView } from './Card.tsx';
import { FileCard } from './file.ts';
import { Languages } from './languages.ts';
import { DocLink, schema } from './schema.ts';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css';
import '@fontsource-variable/caveat';
import '@fontsource-variable/frank-ruhl-libre';
import '@fontsource-variable/noto-naskh-arabic';
import '@fontsource-variable/source-serif-4/wght.css';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './words.css';
import './editor.css';

const DocLinkView = ({ node }: NodeViewProps) => {
  const id: string = node.attrs.id;
  const linked = useLibrary((l) => l.docs.get(id));
  const hue = useLibrary((l) => folderOf(linked, l)?.hue ?? 'grey');
  return (
    <NodeViewWrapper as="span">
      {!linked ? (
        <span className="ref away">
          <Icon name="trash-2" />A deleted document
        </span>
      ) : linked.binned ? (
        <Away doc={linked} />
      ) : (
        <a className={`ref c-${hue}`} href={to.doc(id)} draggable={false}>
          <Icon name="file-text" />
          {nameOf(linked)}
        </a>
      )}
    </NodeViewWrapper>
  );
};

/** A link to a document in the Recycle Bin. Pressing it offers to put that one back. */
function Away({ doc }: { doc: Doc }) {
  const [open, setOpen] = useState(false);
  const link = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={link}
        type="button"
        className="ref away"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="In the Recycle Bin"
        // Without this, pressing the link again would first close the bubble and then open it once more.
        onPointerDown={(e) => open && e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <Icon name="trash-2" />
        {nameOf(doc)}
      </button>
      <AnimatePresence>
        {open && (
          <Popup
            className="bubble gone-b"
            role="dialog"
            aria-label={`${nameOf(doc)} is in the Recycle Bin`}
            dir="ltr"
            lang="en"
            at={() => link.current?.getBoundingClientRect()}
            onMouseDown={(e) => e.preventDefault()}
            onBlur={(e) => e.target !== document.activeElement && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              e.stopPropagation();
              link.current?.focus();
              setOpen(false);
            }}
          >
            {stays(doc.binned!)}
            <button ref={first} type="button" className="btn outline sm" onClick={() => restore(doc.id)}>
              Put it back
            </button>
          </Popup>
        )}
      </AnimatePresence>
    </>
  );
}

/** Buttons and what floats beside them take care of themselves. The text doesn't hear them, only something dragged. */
const own = (what: string) => ({
  stopEvent: ({ event }: { event: Event }) => !/^dr[ao]/.test(event.type) && !!(event.target as Element).closest?.(what),
});

/** Everything it takes to show a document. The editor adds what you need to write in one. */
export const show = [
  ...schema.filter((e) => e !== DocLink && e !== FileCard),
  DocLink.extend({ addNodeView: () => ReactNodeViewRenderer(DocLinkView, { as: 'span', ...own('button, .bubble') }) }),
  FileCard.extend({ addNodeView: () => ReactNodeViewRenderer(FileView, own('button, input')) }),
  Languages,
];
