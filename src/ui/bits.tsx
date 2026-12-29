import { motion } from 'motion/react';
import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import { bouncy } from './motion.ts';

// A hue is the name of a colour in ui.css, which says how it looks in both themes.

/** Zuno's Z. */
export const Zed = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
    <path d="M2.5 2.5h13v3.1L7.4 12.7h8.1v2.8h-13v-3.1l8.1-7.1H2.5z" />
  </svg>
);

/** The workspace's sign, in the colour you gave it. */
export const Sign = ({ hue, small }: { hue: string; small?: boolean }) => (
  <span className={`sign c-${hue} ${small ? 's24' : ''}`}>
    <Zed />
  </span>
);

type AvatarProps = { initials: string; hue: string; picture?: string; size?: 20 | 24 | 28 | 32 | 48 | 64 };
export function Avatar({ initials, hue, picture, size = 24 }: AvatarProps) {
  // An account's picture comes from Google, GitHub or Discord, so it can be missing: offline, for example.
  const [missing, setMissing] = useState<string>();
  return (
    <span className={`av s${size} c-${hue}`} aria-hidden="true">
      {picture && picture !== missing ? (
        <img src={picture} alt="" onError={() => setMissing(picture)} />
      ) : (
        initials || <Icon name="user-round" size={size < 48 ? 14 : 28} />
      )}
    </span>
  );
}

export const FolderMark = ({ hue, open, solid }: { hue: string; open?: boolean; solid?: boolean }) => (
  <span className={`ft c-${hue} ${solid ? 'solid' : ''}`}>
    <Icon name={open ? 'folder-open' : 'folder'} />
  </span>
);

export const PageMark = ({ hue }: { hue: string }) => (
  <span className={`ft c-${hue}`}>
    <Icon name="file-text" />
  </span>
);

/** A paper tag. It swings in from its hole when you add it, and again when you point at it. */
export function PaperTag({ name, hue, href }: { name: string; hue: string; href?: string }) {
  const Paper = href ? motion.a : motion.span;
  return (
    <Paper
      className={`tg c-${hue}`}
      {...(href && { href, draggable: false })}
      dir="auto"
      initial={{ rotate: -24, opacity: 0 }}
      animate={{ rotate: 0, opacity: 1 }}
      exit={{ opacity: 0, scale: 0.7 }}
      whileHover={{ rotate: -4 }}
      transition={bouncy}
    >
      <svg className="cap" viewBox="0 0 15 24" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M15 0h-3.3a4 4 0 0 0-3 1.4L1 10.2a2.8 2.8 0 0 0 0 3.6l7.7 8.8a4 4 0 0 0 3 1.4H15zM9.8 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"
        />
      </svg>
      <span>{name}</span>
    </Paper>
  );
}

/** The same tag, small, for lists. */
export const TagMark = ({ hue }: { hue: string }) => (
  <svg className={`mt c-${hue}`} viewBox="0 0 18 14" aria-hidden="true">
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M16 0H7.3a2.5 2.5 0 0 0-1.9.9L.7 5.7a2 2 0 0 0 0 2.6l4.7 4.8a2.5 2.5 0 0 0 1.9.9H16a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zM6.3 5.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"
    />
  </svg>
);

/** What stands in front of a name in a list, for each kind of thing. */
export const Mark = ({ kind, hue }: { kind: 'doc' | 'folder' | 'tag'; hue: string }) =>
  kind === 'tag' ? <TagMark hue={hue} /> : kind === 'folder' ? <FolderMark hue={hue} /> : <PageMark hue={hue} />;

/** The classes for a strip across the top of a page. Lime is Zuno's own colour, so its strip has a look of its own. */
export const strip = (hue: string) => `band graph c-${hue} ${hue === 'lime' ? '' : 'place'}`;

/** The colours by name. Never the colour alone: people who can't tell two apart read which one is on. */
export const hueNames = {
  lime: 'Lime',
  blue: 'Blue',
  orange: 'Orange',
  violet: 'Violet',
  pink: 'Pink',
  yellow: 'Yellow',
  green: 'Green',
  grey: 'Grey',
} as const;
type Hue = keyof typeof hueNames;

/** How long something still waits in the bin. The ring empties as the days go by. */
export const Left = ({ days, of }: { days: number; of: number }) => (
  <span className={`left ${days < 7 ? 'soon' : ''}`}>
    <span className="ring" style={{ '--left': `${(days / of) * 100}%` } as CSSProperties} />
    {days} {days === 1 ? 'day' : 'days'} left
  </span>
);

/** Each kind of fact you can note, as an icon. */
export const factIcons = { words: 'type', day: 'calendar', number: 'hash', choice: 'circle-dot', yes: 'square-check-big' } as const satisfies Record<string, IconName>;
/** The icon of one fact. An amount of money gets coins. */
export const factIcon = ({ kind, value }: { kind: keyof typeof factIcons; value: string }): IconName =>
  kind === 'number' && /\p{Sc}/u.test(value) ? 'coins' : factIcons[kind];

/** One of a few choices: "Waiting" */
export const Pill = ({ hue, children }: { hue: string; children: string }) => (
  <span className={`pill c-${hue}`}>
    <span className="cut" dir="auto">
      {children}
    </span>
  </span>
);

/** What Zuno knows by itself, on a grey card with a lock, because nobody can change it here. */
export const Given = ({ title, rows, children }: { title: string; rows: [string, ReactNode][]; children?: ReactNode }) => (
  <section className="given">
    <h2>
      <Icon name="lock-keyhole" />
      {title}
    </h2>
    <dl className="facts">
      {rows.map(
        ([name, value]) =>
          value !== undefined && (
            <div key={name}>
              <dt>{name}</dt>
              <dd className={value ? '' : 'no'}>{value || 'Can’t be read here'}</dd>
            </div>
          ),
      )}
    </dl>
    {children}
  </section>
);

export const Yes = () => (
  <span className="yes" aria-hidden="true">
    <Icon name="check" size={12} />
  </span>
);

type HuesProps = {
  label: string;
  value: string;
  onPick: (hue: Hue) => void;
  /** The thing itself, in one of the colours: a folder, a tag, a sign, your initials. */
  mark: (hue: Hue) => ReactNode;
  /** Lime is Zuno's own colour, so only the workspace's sign can have it. */
  lime?: boolean;
  inMenu?: boolean;
};
export function Hues({ label, value, onPick, mark, lime, inMenu }: HuesProps) {
  const hues = (Object.keys(hueNames) as Hue[]).filter((h) => lime || h !== 'lime');
  // In a menu the arrow keys belong to the menu.
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || inMenu) return;
    e.preventDefault();
    const next = (hues.indexOf(value as Hue) + step + hues.length) % hues.length;
    onPick(hues[next]);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <div className="hues" role={inMenu ? 'group' : 'radiogroup'} aria-label={label} onKeyDown={keys}>
      {hues.map((h) => (
        <button
          key={h}
          type="button"
          className="hue"
          role={inMenu ? 'menuitemradio' : 'radio'}
          aria-checked={h === value}
          aria-label={hueNames[h]}
          title={hueNames[h]}
          tabIndex={!inMenu && h === value ? 0 : -1}
          onClick={() => onPick(h)}
        >
          {mark(h)}
          {h === value && <Yes />}
        </button>
      ))}
    </div>
  );
}
