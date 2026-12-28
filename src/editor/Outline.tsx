import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { langOf } from '../library/text.ts';
import { Icon } from '../ui/Icon.tsx';
import { pop, spring } from '../ui/motion.ts';
import { headingsOf, jumpTo } from './contents.ts';

type Props = { editor: Editor; title: string };

/** The headings of the document, with the one you are reading lit up. In Pages, each with its page. */
export function Outline({ editor, title, onPick }: Props & { onPick?: () => void }) {
  const headings = useEditorState({ editor, selector: ({ editor: e }) => headingsOf(e.state) });
  const [at, setAt] = useState(-1);
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const stage = editor.view.dom.closest('.stage')!;
    const look = () => {
      const line = stage.getBoundingClientRect().top + 160;
      setAt(headings.findLastIndex((h) => (editor.view.nodeDOM(h.pos) as HTMLElement | null)?.getBoundingClientRect().top! < line));
    };
    look();
    stage.addEventListener('scroll', look, { passive: true });
    return () => stage.removeEventListener('scroll', look);
  }, [editor, headings]);
  useEffect(() => void list.current!.children[at + 1]?.scrollIntoView({ block: 'nearest' }), [at]);

  const jump = (i: number) => {
    onPick?.();
    jumpTo(i < 0 ? editor.view.dom.closest('.sheet')! : (editor.view.nodeDOM(headings[i].pos) as Element));
  };
  const row = (i: number, text: string, page?: number, deep = false) => (
    <button
      key={i}
      type="button"
      className={deep ? 'deep' : ''}
      aria-current={i === at || undefined}
      aria-label={page ? `${text}, page ${page}` : undefined}
      onClick={() => jump(i)}
    >
      {i === at && <motion.span layoutId="here" className="here" transition={spring} />}
      <span className="grow" dir="auto" lang={langOf(text)}>
        {text}
      </span>
      {page && <span className="num">{page}</span>}
    </button>
  );
  return (
    <nav ref={list} className="toc" aria-label="Outline">
      {row(-1, title, headings.some((h) => h.page) ? 1 : undefined)}
      {headings.map((h, i) => row(i, h.text, h.page, h.deep))}
    </nav>
  );
}

/** The same beside the text, where the window has room for it. */
export const OutlineCard = ({ onClose, ...props }: Props & { onClose: () => void }) => (
  <motion.div className="pop toc-card" {...pop} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
    <header>
      Outline
      <button type="button" className="btn ghost sm icon" aria-label="Close the outline" title="Close" onClick={onClose}>
        <Icon name="x" />
      </button>
    </header>
    <Outline {...props} />
  </motion.div>
);
