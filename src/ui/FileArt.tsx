import { useState, type ReactNode } from 'react';
import { clock } from './clock.ts';
import { Icon, type IconName } from './Icon.tsx';
import './files.css';

/** What each kind of file looks like: its colour, its icon, and what a group of them is called. */
export const fileKinds = {
  picture: { hue: 'yellow', icon: 'image', name: 'Pictures' },
  sound: { hue: 'violet', icon: 'audio-lines', name: 'Sound' },
  video: { hue: 'pink', icon: 'film', name: 'Video' },
  pdf: { hue: 'orange', icon: 'file-text', name: 'PDF' },
  word: { hue: 'blue', icon: 'file-type', name: 'Word' },
  sheet: { hue: 'green', icon: 'table-2', name: 'Spreadsheets' },
  other: { hue: 'grey', icon: 'package', name: 'Other' },
} as const satisfies Record<string, { hue: string; icon: IconName; name: string }>;
export type FileKind = keyof typeof fileKinds;

export const KindMark = ({ kind, icon, big }: { kind: FileKind; icon?: IconName; big?: boolean }) => (
  <span className={`ki c-${fileKinds[kind].hue} ${big ? 's34' : ''}`}>
    <Icon name={icon ?? fileKinds[kind].icon} />
  </span>
);

/** Its name without the ending, for the front of a sleeve or the top of a sheet. */
const bare = (name: string) => name.replace(/\.\w{1,5}$/, '');

type Props = {
  kind: FileKind;
  name: string;
  /** What it is, in a word: "PDF", "ZIP" */
  say: string;
  /** Where the browser can show it from. Empty until that is ready. */
  url: string;
  /** The language its name is in, where that changes how it should look. */
  lang?: string;
};
/** A file as the thing it is. What this browser can't show is a sheet with its name on it. */
export function FileArt({ kind, name, say, url, lang }: Props) {
  const [bad, setBad] = useState('');
  const [long, setLong] = useState(0);
  const title = (
    <b dir="auto" lang={lang}>
      {bare(name)}
    </b>
  );
  const seen = kind === 'picture' || kind === 'video';
  if (seen && !bad)
    return (
      <span className="thing" aria-hidden="true">
        {kind === 'picture' ? (
          <span className="shot">{url && <img src={url} alt="" loading="lazy" onError={() => setBad(url)} />}</span>
        ) : (
          <span className="reel">
            <video
              src={url ? `${url}#t=0.5` : undefined}
              preload="metadata"
              muted
              playsInline
              tabIndex={-1}
              onLoadedMetadata={(e) => setLong(e.currentTarget.duration)}
              onError={() => setBad(url)}
            />
            <span className="go-p">
              <Icon name="play" />
            </span>
            {Number.isFinite(long) && long > 0 && <small className="num">{clock(long)}</small>}
          </span>
        )}
      </span>
    );
  if (kind === 'sound')
    return (
      <span className="thing" aria-hidden="true">
        <Disc>{title}</Disc>
      </span>
    );
  if (kind === 'other')
    return (
      <span className="thing" aria-hidden="true">
        <Parcel />
      </span>
    );
  return (
    <Paper icon={fileKinds[kind].icon} say={say} sheet={kind === 'sheet'}>
      {title}
    </Paper>
  );
}

const Many = ({ n }: { n: number }) => Array.from({ length: n }, (_, i) => <i key={i} />);

/** A sheet with a tab that says what it is. */
export const Paper = ({ icon, say, sheet, children }: { icon: IconName; say: string; sheet?: boolean; children?: ReactNode }) => (
  <span className="pp" aria-hidden="true">
    <span className="tab">
      <Icon name={icon} size={14} />
      {say}
    </span>
    {sheet ? (
      <span className="leaf-f sheet">
        <span className="cells">
          <Many n={21} />
        </span>
      </span>
    ) : (
      <span className="leaf-f">
        {children}
        <span className="lns">
          <Many n={9} />
        </span>
      </span>
    )}
  </span>
);

/** A record in its sleeve. */
export const Disc = ({ on, children }: { on?: boolean; children?: ReactNode }) => (
  <span className="disc" aria-hidden="true">
    <span className={on ? 'lp on' : 'lp'}>
      <i />
    </span>
    <span className="sleeve">{children}</span>
  </span>
);

/** A closed box, for everything Zuno can keep but not look into. */
export const Parcel = () => (
  <svg className="box-i" viewBox="0 0 150 104">
    <path d="M14 34h122v58a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill="var(--c-soft)" stroke="var(--c-ink)" strokeWidth="2.5" />
    <rect x="6" y="10" width="138" height="26" rx="7" fill="var(--c)" />
    <path d="M75 10v60" stroke="var(--c-ink)" strokeWidth="2.5" />
    <path d="M75 16h7M68 23h7M75 30h7M68 37h7M75 44h7M68 51h7" stroke="var(--c-on)" strokeWidth="3" />
    <rect x="67" y="58" width="16" height="22" rx="5" fill="var(--c)" stroke="var(--c-ink)" strokeWidth="2.5" />
  </svg>
);
