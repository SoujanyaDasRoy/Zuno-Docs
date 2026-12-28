import type { Editor } from '@tiptap/core';
import { AllSelection, NodeSelection, Selection } from '@tiptap/pm/state';
import { NodeViewWrapper, useEditorState, type NodeViewProps } from '@tiptap/react';
import { AnimatePresence } from 'motion/react';
import type { MouseEvent, ReactNode } from 'react';
import { fileIn, kindOf, sayKind, viewType, type Asset } from '../library/files.ts';
import { restoreFile, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { useShown } from '../library/pictures.ts';
import { hand, openFile } from '../library/takeout.ts';
import { langOf, sizeOf } from '../library/text.ts';
import { stays } from '../library/when.ts';
import { clock } from '../ui/clock.ts';
import { Disc, fileKinds } from '../ui/FileArt.tsx';
import { useMedia } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { usePlayer } from '../ui/player.ts';
import { PlayButton, Speed, Track } from '../ui/Player.tsx';
import { Popup } from '../ui/Popup.tsx';
import { toast } from '../ui/Toast.tsx';
import { Big, Tray } from '../ui/Tray.tsx';
import { picking, removeBlock, replaceFile } from './blocks.ts';
import { Tool } from './Tool.tsx';

/** A file on a card in the text: a slice of its card in Assets, on one line. A recording plays right there. */
export function FileView({ node, editor, getPos }: NodeViewProps) {
  const file = useLibrary((l) => l.files.get(fileIn({ type: 'file', attrs: node.attrs }) ?? ''));
  // As with a picture, the press selects it. On a phone that doesn't bring up the keyboard.
  const press = (e: MouseEvent) => {
    const pos = getPos();
    if (!editor.isEditable || pos === undefined || (e.target as Element).closest('button, input')) return;
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
  };
  return (
    <NodeViewWrapper onMouseDown={press}>
      {!file || file.binned ? (
        <Row name={file?.name ?? node.attrs.name} say={file?.binned ? stays(file.binned) : 'Not on this device any more'} away>
          {file && (
            <button type="button" className="btn outline sm" onClick={() => restoreFile(file.id)}>
              Put it back
            </button>
          )}
        </Row>
      ) : kindOf(file) === 'sound' ? (
        <Sound file={file} />
      ) : (
        <Plain file={file} />
      )}
    </NodeViewWrapper>
  );
}

type RowProps = { file?: Asset; name: string; say: string; away?: boolean; children?: ReactNode };
const Row = ({ file, name, say, away, children }: RowProps) => {
  const kind = file ? kindOf(file) : 'pdf';
  return (
    <div className={`att c-${fileKinds[kind].hue} ${away ? 'away' : ''}`} role="group" aria-label={`File: ${name}`}>
      <span className={`att-i ${away ? '' : 'graph'}`} aria-hidden="true">
        <span className={`wee ${kind === 'sheet' ? 'sheet' : ''}`}>{kind !== 'sheet' && <Icon name={fileKinds[kind].icon} />}</span>
      </span>
      <span className="grow">
        <b className="cut" dir="auto" lang={langOf(name)}>
          {name}
        </b>
        <small>{say}</small>
      </span>
      {children}
    </div>
  );
};

/** The browser opens some kinds of files. The others can only be downloaded. */
function Plain({ file }: { file: Asset }) {
  const opens = !!viewType(file);
  return (
    <Row file={file} name={file.name} say={`${sayKind(file)}, ${sizeOf(file.file.size)}`}>
      <button type="button" className="btn outline" aria-label={`${opens ? 'Open' : 'Download'} ${file.name}`} onClick={() => openFile(file)}>
        <Icon name={opens ? 'arrow-up-right' : 'download'} />
        <span>{opens ? 'Open' : 'Download'}</span>
      </button>
    </Row>
  );
}

function Sound({ file }: { file: Asset }) {
  const player = usePlayer(useShown(`picture:${file.id}`));
  if (player.broken) return <Plain file={file} />;
  const lang = langOf(file.name);
  return (
    <div className="att play-a c-violet" role="group" aria-label={`Recording: ${file.name}`}>
      <audio {...player.audio} />
      <span className="att-i graph" aria-hidden="true">
        <Disc on={player.on}>
          <b dir="auto" lang={lang}>
            {file.name.replace(/\.\w{1,5}$/, '')}
          </b>
        </Disc>
      </span>
      <PlayButton on={player.on} onClick={player.flip} />
      <span className="grow">
        <span className="line-1">
          <b className="cut" dir="auto" lang={lang}>
            {file.name}
          </b>
          <small className="num">
            <span className="at">{clock(player.at)} of </span>
            {clock(player.long)}
          </small>
        </span>
        <Track {...player} />
      </span>
      <Speed {...player} />
    </div>
  );
}

/** What you can do with the card you selected: a bar under it on a computer, a panel at the bottom of a phone. */
export function FileTools({ editor, near, phone }: { editor: Editor; near: boolean; phone: boolean }) {
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { selection } = e.state;
      if (!e.isEditable || !(selection instanceof NodeSelection) || selection.node.type.name !== 'file') return null;
      return { pos: selection.from, id: fileIn({ type: 'file', attrs: selection.node.attrs }) ?? '' };
    },
  });
  const file = useLibrary((l) => l.files.get(now?.id ?? ''));
  const busy = picking.use();
  const touch = useMedia('(pointer: coarse)');
  if (!now || busy || !(near || touch)) return <AnimatePresence />;

  const { pos } = now;
  const card = () => (editor.isDestroyed ? null : (editor.view.nodeDOM(pos) as Element | null)?.querySelector('.att'));
  const here = file && !file.binned;
  const replace = () => replaceFile(editor, pos);
  const takeOut = () => {
    removeBlock(editor, pos);
    toast(file ? 'Taken out of the document. The file is still in Assets.' : 'Taken out of the document', 'Undo', () => editor.commands.undo());
  };
  /** On a phone the panel stays for as long as the card is selected, so the cursor goes to the nearest words. */
  const close = () => {
    const { doc, tr } = editor.state;
    const at = doc.resolve(pos);
    editor.view.dispatch(tr.setSelection(Selection.findFrom(at, 1, true) ?? Selection.findFrom(at, -1, true) ?? new AllSelection(doc)));
    editor.commands.blur();
  };
  return (
    <AnimatePresence>
      {phone ? (
        <Tray key="tray" label="This file" about={card} onClose={close}>
          <div className="slabs">
            {here && <Big icon="download" text="Download" onClick={() => hand(file.file, file.name)} />}
            <Big icon="replace" text="Replace" onClick={replace} />
            {here && <Big icon="images" text="In Assets" onClick={() => (location.hash = to.asset(file.id))} />}
            <Big icon="trash-2" text="Take it out" red onClick={takeOut} />
          </div>
        </Tray>
      ) : (
        <Popup
          key="bar"
          className="kit"
          role="toolbar"
          aria-label="This file"
          align="center"
          at={() => {
            const box = card()?.getBoundingClientRect();
            return box && new DOMRect(box.x, box.y - 4, box.width, box.height + 8);
          }}
          onKeyDown={(e) => e.key === 'Escape' && editor.commands.focus()}
        >
          {here && (
            <Tool icon="download" label="Download this file" onClick={() => hand(file.file, file.name)}>
              Download
            </Tool>
          )}
          <Tool icon="replace" label="Replace it with another file" onClick={replace}>
            Replace
          </Tool>
          {here && (
            <a className="btn" href={to.asset(file.id)}>
              <Icon name="images" />
              Show in Assets
            </a>
          )}
          <span className="vsep" />
          <Tool icon="trash-2" label="Take it out of the document" onClick={takeOut} />
        </Popup>
      )}
    </AnimatePresence>
  );
}
