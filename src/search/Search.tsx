import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { askable, factNamed, hueOf, sayFact } from '../library/facts.ts';
import { findFiles, kindOf, sayKind, usedIn, type Asset } from '../library/files.ts';
import { nameOf, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf, isLive, isRightIn } from '../library/places.ts';
import { fits, named, search, spanNames, type Cut, type Filter, type Span } from '../library/search.ts';
import { count, langOf, sizeOf } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { Avatar, factIcon, Mark, Pill } from '../ui/bits.tsx';
import { fileKinds } from '../ui/FileArt.tsx';
import { FactFilter, Filter as Chip } from '../ui/Filter.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import type { MenuItem } from '../ui/Menu.tsx';
import { Modal } from '../ui/Modal.tsx';
import './search.css';

/** Something to do from the search box. One that `names` can take what you typed as a name. */
export type Action = { name: string; icon: IconName; run: (typed: string) => void; names?: boolean };
/** A page that isn't a document, folder or tag. `words` are other words people may look for it with. */
export type Page = { name: string; icon: IconName; href: string; words?: string; part?: string };

type Props = {
  open: boolean;
  onClose: () => void;
  phone: boolean;
  actions?: Action[];
  pages?: Page[];
  /** With this, you choose one thing here, and its address is handed over instead of opened. `label` says what for. */
  onPick?: (address: string) => void;
  label?: string;
  /** Choose from documents only, not from folders and tags. */
  docsOnly?: boolean;
};

export const Search = ({ open, onClose, onPick, label = 'Search', ...box }: Props) => (
  <Modal open={open} onClose={onClose} label={label} className="cmd">
    <Box onClose={onClose} onPick={onPick} {...box} />
  </Modal>
);

const MOST = 8;
const FEW = 4;
type Row = { id: string; front: ReactNode; text: ReactNode; end?: ReactNode; run: () => void };

function Box({ onClose, phone, actions = [], pages = [], onPick, docsOnly }: Omit<Props, 'open' | 'label'>) {
  const docs = useLibrary((l) => l.docs);
  const folders = useLibrary((l) => l.folders);
  const tags = useLibrary((l) => l.tags);
  const files = useLibrary((l) => l.files);
  const people = useLibrary((l) => l.people);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const [filter, setFilter] = useState<Filter>({});
  const box = useRef<HTMLInputElement>(null);

  // A phone has room for about 25 letters.
  const what = !docsOnly
    ? 'Find a document, folder or tag'
    : !actions.length
      ? 'Find a document'
      : phone
        ? 'Find or name a document'
        : 'Find a document, or name a new one';
  const typed = query.trim();
  const open = onPick ?? ((address: string) => void (location.hash = address));
  const fit = fits(filter, { docs, folders });
  const found = search({ docs, folders, tags }, typed).filter(({ doc }) => fit(doc));
  const live = [...docs.values()].filter(isLive);
  const { facts: asked = {}, ...others } = filter;
  const narrowed = [...Object.values(others), ...Object.values(asked)].some(Boolean);
  // The filters are about documents, so with one of them on, files stay out of it.
  const things = typed && !onPick && !narrowed ? findFiles([...files.values()], typed) : [];
  const holding = (kind: string, test: (doc: Doc) => boolean) => {
    const n = live.filter(test).length;
    return n ? `${kind}, ${count(n, 'document')}` : kind;
  };
  const places = named(
    [
      ...folders.map((f) => ({
        name: f.name,
        href: to.folder(f.id),
        mark: <Mark kind="folder" hue={f.hue} />,
        part: holding('Folder', (d) => isRightIn(f.id, d, { docs, folders })),
      })),
      ...tags.map((t) => ({
        name: t.name,
        href: to.tag(t.id),
        mark: <Mark kind="tag" hue={t.hue} />,
        part: holding('Tag', (d) => d.tags.includes(t.id)),
      })),
      ...pages.map((p) => ({ ...p, mark: <Icon name={p.icon} /> })),
    ],
    typed,
  );
  const called = typed ? actions.filter((a) => a.names) : [];

  const lead = (mark: ReactNode) => <span className="lead">{mark}</span>;
  const parts: { name: string; more: number; rows: Row[] }[] = [
    {
      name: typed || narrowed ? 'Documents' : 'Recent documents',
      more: found.length - MOST,
      rows: found.slice(0, MOST).map(({ doc, title, line }) => {
        const home = folderOf(doc, { docs, folders });
        const facts = Object.keys(asked).flatMap((name) => (asked[name] && factNamed(name, doc)) || []);
        return {
          id: doc.id,
          front: (
            <span className={`tile c-${home?.hue ?? 'grey'}`}>
              <Icon name="file-text" />
            </span>
          ),
          text: (
            <>
              <Found cut={title} empty="Untitled" />
              <Found cut={line} />
            </>
          ),
          end: facts.length ? (
            <span className="asked">
              {facts.map((fact) =>
                fact.kind === 'choice' ? (
                  <Pill key={fact.name} hue={hueOf(fact.value)}>
                    {fact.value}
                  </Pill>
                ) : (
                  <span key={fact.name}>
                    <Icon name={factIcon(fact)} size={14} />
                    {sayFact(fact)}
                  </span>
                ),
              )}
            </span>
          ) : (
            home && (
              <>
                <Icon name="folder" size={14} />
                {home.name}
              </>
            )
          ),
          run: () => open(to.doc(doc.id)),
        };
      }),
    },
    {
      name: 'Files',
      more: things.length - FEW,
      rows: things.slice(0, FEW).map(({ file, name, line }) => ({
        id: file.id,
        front: (
          <span className={`tile c-${fileKinds[kindOf(file)].hue}`}>
            <Icon name={fileKinds[kindOf(file)].icon} />
          </span>
        ),
        text: (
          <>
            <Found cut={name} />
            <Found cut={line.some(Boolean) ? line : [whereIs(file, docs), '', '']} />
          </>
        ),
        end: sizeOf(file.file.size),
        run: () => open(to.asset(file.id)),
      })),
    },
    {
      name: onPick ? 'Folders and tags' : 'Go to',
      more: docsOnly ? 0 : places.length - MOST,
      rows: (!docsOnly && (typed || onPick) ? places.slice(0, MOST) : []).map(({ thing, name }) => ({
        id: thing.href,
        front: lead(thing.mark),
        text: <Found cut={name} />,
        end: thing.part,
        run: () => open(thing.href),
      })),
    },
    {
      name: 'Do',
      more: 0,
      rows: [
        ...named(narrowed && !typed ? [] : actions, typed).map(({ thing, name }) => ({
          id: thing.name,
          front: lead(<Icon name={thing.icon} />),
          text: <Found cut={name} />,
          run: () => thing.run(''),
        })),
        ...called.map((a) => ({
          id: `${a.name} called`,
          front: lead(<Icon name={a.icon} />),
          text: <Found cut={[`${a.name} called “${typed}”`, '', '']} />,
          run: () => a.run(typed),
        })),
      ],
    },
  ].filter((part) => part.rows.length);
  const rows = parts.flatMap((part) => part.rows);
  const now = Math.min(at, rows.length - 1);
  const run = (row: Row) => {
    onClose();
    row.run();
  };

  const keys = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.nativeEvent.isComposing || (!step && e.key !== 'Enter')) return;
    e.preventDefault();
    if (!rows.length) return;
    if (!step) return run(rows[now]);
    const next = (now + step + rows.length) % rows.length;
    setAt(next);
    document.getElementById(`hit-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  const narrow = (part: Filter) => {
    setFilter({ ...filter, ...part });
    setAt(0);
    // The button that was pressed is gone now. On a phone, typing on would bring up the keyboard over the results.
    if (!phone) box.current?.focus();
  };
  const own = askable(live, asked).map((fact) => (
    <FactFilter key={fact.name} {...fact} value={asked[fact.name]} onPick={(way) => narrow({ facts: { ...asked, [fact.name]: way } })} />
  ));
  const chip = (key: keyof Filter, name: string, by: string, icon: IconName, value: string | undefined, items: MenuItem[]) => (
    <Chip name={name} by={by} icon={icon} value={value} items={items} onClear={() => narrow({ [key]: undefined })} />
  );
  const since = (key: 'edited' | 'made') =>
    (Object.keys(spanNames) as Span[]).map((span) => ({
      text: spanNames[span].replace('l', 'L'),
      icon: 'calendar' as const,
      pick: () => narrow({ [key]: span }),
    }));

  return (
    <>
      <div className="cmd-q">
        <Icon name="search" size={18} />
        <input
          ref={box}
          role="combobox"
          aria-expanded="true"
          aria-controls="hits"
          aria-activedescendant={rows.length ? `hit-${now}` : undefined}
          aria-label={onPick ? what : 'Search'}
          placeholder={onPick ? what : phone ? 'Search or do something' : 'Search, or type what you want to do'}
          autoFocus
          autoComplete="off"
          enterKeyHint="go"
          dir="auto"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={keys}
        />
        <button type="button" className="kbd" aria-label="Close search" onClick={onClose}>
          {phone ? <Icon name="x" size={18} /> : 'Esc'}
        </button>
      </div>
      <div className="cmd-f">
        {phone && own}
        {chip(
          'folder',
          'Folder',
          'folder',
          'folder',
          folders.find((f) => f.id === filter.folder)?.name,
          folders.map((f) => ({ text: f.name, front: <Mark kind="folder" hue={f.hue} />, pick: () => narrow({ folder: f.id }) })),
        )}
        {chip(
          'tag',
          'Tag',
          'tag',
          'tag',
          tags.find((t) => t.id === filter.tag)?.name,
          tags.map((t) => ({ text: t.name, front: <Mark kind="tag" hue={t.hue} />, pick: () => narrow({ tag: t.id }) })),
        )}
        {chip(
          'by',
          'Edited by',
          'who edited it last',
          'user-round',
          filter.by && people[filter.by].name,
          [...new Set(live.map((d) => d.by))].map((id) => ({
            text: people[id].name,
            front: <Avatar {...people[id]} size={20} />,
            pick: () => narrow({ by: id }),
          })),
        )}
        {chip('edited', 'Edited', 'when it was edited', 'calendar', filter.edited && spanNames[filter.edited], since('edited'))}
        {chip('made', 'Made', 'when it was made', 'calendar', filter.made && spanNames[filter.made], since('made'))}
        {!phone && own.length > 0 && <span className="vsep" />}
        {!phone && own}
      </div>
      <div className="menu" id="hits" role="listbox" aria-label="Results">
        {!found.length && !things.length && !(typed && places.length && !docsOnly) && (
          <p className="none">
            {typed ? 'Nothing has all of those words. Try fewer of them.' : live.length ? 'No documents match.' : 'No documents yet. Start with a blank one.'}
          </p>
        )}
        {parts.map((part) => (
          <div key={part.name} role="group" aria-label={part.name}>
            <p className="menu-l" aria-hidden="true">
              {part.name}
            </p>
            {part.rows.map((row) => {
              const i = rows.indexOf(row);
              return (
                <button
                  key={row.id}
                  id={`hit-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === now}
                  tabIndex={-1}
                  className={`mi ${i === now ? 'on' : ''}`}
                  onClick={() => run(row)}
                  onPointerMove={() => i !== now && setAt(i)}
                >
                  {row.front}
                  <span className="grow">{row.text}</span>
                  {row.end && <span className="end">{row.end}</span>}
                </button>
              );
            })}
            {part.more > 0 && <p className="none">{part.more} more. Type another word to narrow it down.</p>}
          </div>
        ))}
      </div>
      <div className="keys">
        <span>
          <span className="kbd">
            <Icon name="arrow-up" size={12} />
          </span>
          <span className="kbd">
            <Icon name="arrow-down" size={12} />
          </span>
          Move
        </span>
        <span>
          <span className="kbd">
            <Icon name="corner-down-left" size={12} />
          </span>
          {onPick ? 'Choose' : 'Open'}
        </span>
        <span className="grow" />
        <span role="status">
          {typed || narrowed
            ? [found.length || !things.length ? count(found.length, 'document') : [], things.length ? count(things.length, 'file') : []].flat().join(', ')
            : 'Looks inside documents too'}
        </span>
      </div>
    </>
  );
}

/** "Picture, used in Night reading room" */
const whereIs = (file: Asset, docs: ReadonlyMap<string, Doc>) => {
  const places = usedIn(file.id, docs);
  const where = places.length === 1 ? nameOf(places[0].doc) : count(places.length, 'document');
  return `${sayKind(file)}, ${places.length ? `used in ${where}` : 'not used yet'}`;
};

const Found = ({ cut: [before, match, after], empty = '' }: { cut: Cut; empty?: string }) => (
  <span className="cut" dir="auto" lang={langOf(before + match + after)}>
    {before + match + after ? before : empty}
    {match && <mark>{match}</mark>}
    {after}
  </span>
);
