import { useEffect, useRef, useState } from 'react';
import { nameOf, useLibrary } from '../library/library.ts';
import { together } from '../library/places.ts';
import { fileName, hand, holdsFiles } from '../library/takeout.ts';
import type { Doc, Piece } from '../library/types.ts';
import { Yes } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { didntLoad, sayWhy } from '../ui/late.ts';
import { first } from '../ui/Modal.tsx';
import { toast } from '../ui/Toast.tsx';
import { SIGNS, toMarkdown } from './markdown.ts';
import { fileOf, shotsOf } from './save.ts';
import { along, titled, toHtml, toText, type Kind } from './write.ts';
import './download.css';

const ways = [
  { kind: 'word', hue: 'blue', icon: 'file-type', name: 'Word', about: 'To go on writing in Word', end: 'docx' },
  { kind: 'pdf', hue: 'orange', icon: 'file-text', name: 'PDF', about: 'To print or send. It looks the same everywhere', short: 'Looks the same everywhere', end: 'pdf' },
  { kind: 'web', hue: 'green', icon: 'globe', name: 'Web page', about: 'One file that opens in any browser', end: 'html' },
  { kind: 'markdown', hue: 'violet', icon: 'code-xml', name: 'Markdown', about: 'Plain text, with signs for headings and lists', short: 'Text with signs for headings', end: 'md' },
  { kind: 'text', hue: 'grey', icon: 'text-align-start', name: 'Plain text', about: 'Only the words', end: 'txt' },
] as const;

type Props = { doc: Doc; phone: boolean; onPrint: (name: string) => void; onClose: () => void };

/** Downloading a document: as what, how that looks, and what of it comes along. */
export default function Download({ doc, phone, onPrint, onClose }: Props) {
  const [kind, setKind] = useState<Kind>('word');
  const [name, setName] = useState(() => fileName(nameOf(doc)));
  const [busy, setBusy] = useState(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => void (here.current = false);
  }, []);
  const way = ways.find((w) => w.kind === kind)!;
  const end = kind === 'markdown' && holdsFiles(doc) ? 'zip' : way.end;
  const inside = useLibrary((l) => together(doc, l.docs).length - 1);
  const { comes, stays } = along(doc, kind, inside);

  const make = async () => {
    if (kind === 'pdf') {
      onClose();
      return onPrint(fileName(name));
    }
    setBusy(true);
    try {
      const { file, end } = await fileOf(doc, kind);
      // Closed in the meantime
      if (!here.current) return;
      const called = `${fileName(name)}.${end}`;
      hand(file, called);
      toast(`“${called}” is with your other downloads.`);
      onClose();
    } catch (error) {
      console.error(error);
      if (!here.current) return;
      if (didntLoad(error)) void sayWhy();
      else toast(`Zuno couldn’t make ${kind === 'word' ? 'a Word file' : 'this file'} of it. Your document is as it was. Try another kind of file.`);
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void make();
      }}
    >
      {phone ? (
        <header className="sh-h">
          <h2>Download</h2>
          <button type="button" className="btn ghost icon" aria-label="Close" onClick={onClose}>
            <Icon name="x" size={20} />
          </button>
        </header>
      ) : (
        <h2 dir="auto">Download “{nameOf(doc)}”</h2>
      )}
      <div className="dl-2">
        <div className="ways-d" role="radiogroup" aria-label="As what">
          {ways.map((w) => (
            <label key={w.kind} className={`way c-${w.hue}`}>
              <input ref={w.kind === 'word' ? first : undefined} type="radio" name="as" checked={w.kind === kind} disabled={busy} onChange={() => setKind(w.kind)} />
              <span className="att-i graph" aria-hidden="true">
                <span className="wee">
                  <Icon name={w.icon} />
                </span>
              </span>
              <span className="grow">
                <b>{w.name}</b>
                <small>{phone && 'short' in w ? w.short : w.about}</small>
              </span>
              {w.kind === kind && <Yes />}
            </label>
          ))}
        </div>
        <div>
          {!phone && <Preview doc={doc} kind={kind} hue={way.hue} name={`${name}.${end}`} />}
          <div className="along" role="status">
            {comes.map((line) => (
              <span key={line}>
                <Icon name="check" />
                <span>{line}</span>
              </span>
            ))}
            {stays && (
              <span className="out">
                <Icon name="minus" />
                <span>Stays behind: {stays}</span>
              </span>
            )}
          </div>
        </div>
      </div>
      <footer className={phone ? 'foot-2' : 'dl-f'}>
        {!phone && (
          <>
            <label className="input">
              <input aria-label="Name of the file" value={name} dir="auto" onChange={(e) => setName(e.target.value)} />
              <span>.{end}</span>
            </label>
            <button type="button" className="btn outline" onClick={onClose}>
              Cancel
            </button>
          </>
        )}
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Making the file…' : kind === 'pdf' ? 'Open the print window' : 'Download'}
        </button>
      </footer>
    </form>
  );
}

/** As much of a document as a small sheet has room for. */
const FEW = 12;
const part = (doc: Doc, from: number): Piece => ({ type: 'doc', content: doc.body.content?.slice(from, from + FEW) });

/** How the start of the document looks as such a file. */
function Preview({ doc, kind, hue, name }: { doc: Doc; kind: Kind; hue: string; name: string }) {
  const [sheets, setSheets] = useState<string[]>([]);
  useEffect(() => {
    let here = true;
    const start = { ...doc, body: part(doc, 0) };
    const next = part(doc, FEW);
    const draw = async (body: Piece) => toHtml(body, await shotsOf(body, 'look'));
    void Promise.all([draw(titled(start)), ...(next.content?.length ? [draw(next)] : [])]).then((all) => here && setSheets(all));
    return () => {
      here = false;
    };
  }, [doc]);
  const leaf = (html = '', where = '') => (
    <div className={`leaf-d ${where}`}>
      {where === 'web' && (
        <div className="tabbar">
          <u />
          <u />
          <u />
          <span className="cut">{name}</span>
        </div>
      )}
      <div className="type" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
  return (
    <div className={`look-d graph c-${hue}`} inert aria-hidden="true">
      {kind === 'markdown' ? (
        <div className="leaf-d mono">
          {starts(toMarkdown(doc)).map((line, i) => {
            const signs = SIGNS.exec(line)?.[0].length ?? 0;
            return (
              <p key={i} dir="auto">
                <u>{line.slice(0, signs)}</u>
                {line.slice(signs)}
              </p>
            );
          })}
        </div>
      ) : kind === 'text' ? (
        <div className="leaf-d mono">
          {starts(toText(titled(doc))).map((line, i) => (
            <p key={i} dir="auto">
              {line}
            </p>
          ))}
        </div>
      ) : kind === 'pdf' && sheets.length > 1 ? (
        <>
          {leaf(sheets[1], 'right')}
          {leaf(sheets[0], 'left')}
        </>
      ) : (
        leaf(sheets[0], kind === 'web' ? 'web' : '')
      )}
    </div>
  );
}
const starts = (text: string) => text.split('\n').slice(0, 24).map((line) => line.slice(0, 300));
