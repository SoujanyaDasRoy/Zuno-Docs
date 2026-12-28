import { memo, type ReactNode } from 'react';
import { fileIn, kindOf } from '../library/files.ts';
import { nameOf, useLibrary } from '../library/library.ts';
import { useShown } from '../library/pictures.ts';
import { langOf, linesOf } from '../library/text.ts';
import type { Doc, Piece } from '../library/types.ts';
import { fileKinds, KindMark } from '../ui/FileArt.tsx';
import { Icon } from '../ui/Icon.tsx';

const BLOCKS = 9;

/** The top of a document, drawn small. A very short one gets a title the size of a poster. */
export const Preview = memo(function Preview({ doc }: { doc: Pick<Doc, 'title' | 'body'> }) {
  const title = nameOf({ title: doc.title });
  const lines = linesOf(doc.body);
  const poster = lines.length < 3 && lines.join('').length < 60;
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const size =
    poster && !langOf(title) ? { fontSize: Math.min(118, 500 / (longest * 0.6)), lineHeight: 1, letterSpacing: '-0.052em' } : undefined;
  return (
    <span className={`mini ${poster ? 'poster' : ''}`} aria-hidden="true">
      <span className="m1" dir="auto" lang={langOf(title)} style={size}>
        {title}
      </span>
      {doc.body.content?.slice(0, BLOCKS).map(draw)}
    </span>
  );
});

function draw(piece: Piece, key: number): ReactNode {
  const inside = piece.content?.map(draw);
  const text = { dir: 'auto', lang: langOf(piece.content?.map((c) => c.text).join('') ?? '') };
  switch (piece.type) {
    case 'text':
      return piece.text;
    case 'hardBreak':
      return <br key={key} />;
    case 'heading':
      return (
        <span key={key} className="m2" {...text}>
          {inside}
        </span>
      );
    case 'paragraph':
      return (
        <span key={key} className={piece.attrs?.lead ? 'lead' : ''} {...text}>
          {inside}
        </span>
      );
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return (
        <span key={key} className={`ml ${piece.type}`}>
          {inside}
        </span>
      );
    case 'taskItem':
      return (
        <span key={key} className={piece.attrs?.checked ? 'done' : ''}>
          {inside}
        </span>
      );
    case 'table':
      return (
        <span key={key} className="t" style={{ gridTemplateColumns: columns(piece.content![0]) }}>
          {inside}
        </span>
      );
    case 'tableCell':
    case 'tableHeader': {
      const { hue, colspan = 1, rowspan = 1 } = piece.attrs ?? {};
      return (
        <span key={key} className={`${piece.type} c-${hue}`} data-hue={hue} style={{ gridArea: `span ${rowspan} / span ${colspan}` }}>
          {inside}
        </span>
      );
    }
    case 'pageBreak':
      return <span key={key} className="cut-here" />;
    case 'contents':
      return (
        <span key={key} className="heads-list">
          Contents
        </span>
      );
    case 'equation':
    case 'formula':
      return (
        <span key={key} className={piece.type}>
          <Icon name="square-sigma" />
        </span>
      );
    case 'figure':
      return <Picture key={key} piece={piece} />;
    case 'file':
      return <File key={key} piece={piece} />;
    default:
      return (
        <span key={key} className={piece.type}>
          {inside}
        </span>
      );
  }
}

/** The columns of a table, each as wide as someone made it. */
function columns(first: Piece) {
  const widths = first.content!.flatMap(({ attrs }) => (attrs?.colwidth as number[] | null) ?? Array<number>(Number(attrs?.colspan ?? 1)).fill(0));
  return widths.map((width) => `minmax(0, ${widths.every(Boolean) ? width : 1}fr)`).join(' ');
}

const useFile = (piece: Piece) => useLibrary((l) => l.files.get(fileIn(piece) ?? ''));

function Picture({ piece }: { piece: Piece }) {
  const file = useFile(piece);
  const url = useShown(file?.binned ? '' : String(piece.attrs?.src ?? ''));
  return (
    <span className="fig-b graph">
      {url && (file && kindOf(file) === 'video' ? <video src={`${url}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} /> : <img src={url} alt="" loading="lazy" />)}
    </span>
  );
}

function File({ piece }: { piece: Piece }) {
  const file = useFile(piece);
  const kind = file ? kindOf(file) : 'other';
  return (
    <span className={`att-m c-${fileKinds[kind].hue}`}>
      <KindMark kind={kind} />
      <b dir="auto">{file?.name ?? String(piece.attrs?.name)}</b>
    </span>
  );
}
