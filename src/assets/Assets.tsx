import { AnimatePresence } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { askable } from '../library/facts.ts';
import { filesIn, kindOf, licences, sayKind, timesUsed, type Asset, type FileFilter } from '../library/files.ts';
import { nameOf, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { spanNames, type Span } from '../library/search.ts';
import { hand } from '../library/takeout.ts';
import { count, langOf, sizeOf } from '../library/text.ts';
import { ago } from '../library/when.ts';
import { Sign, strip } from '../ui/bits.tsx';
import { choose } from '../ui/choose.ts';
import { fileKinds, KindMark, type FileKind } from '../ui/FileArt.tsx';
import { FactFilter, Filter } from '../ui/Filter.tsx';
import { useScroll, useStored } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { Card, Uses } from './Card.tsx';
import { fileMenu } from './fileMenu.ts';
import { listed, orderNames, perKind, view } from './list.ts';
import './assets.css';

type Props = {
  phone: boolean;
  /** The button that opens and closes the sidebar. */
  toggle: ReactNode;
  /** For the top of a phone: the workspace's name, and your picture. */
  workspace: ReactNode;
  account: ReactNode;
  onAdd: (files: File[]) => void;
  /** Asks which document it should go in. */
  onUse: (file: Asset) => void;
  /** Makes a document from it. */
  onOpen: (file: Asset) => void;
  onBin: (file: Asset) => void;
};

/** Enough to fill a big screen a few times over. The rest wait behind a button, so many photos don't all load at once. */
const MANY = 60;
const kinds = Object.keys(fileKinds) as FileKind[];

/** Every picture and file you use, to find again and use again. */
export function Assets({ phone, toggle, workspace, account, onAdd, onUse, onOpen, onBin }: Props) {
  const files = useLibrary((l) => l.files);
  const docs = useLibrary((l) => l.docs);
  const space = useLibrary((l) => l.space);
  const now = view.use();
  const [look, setLook] = useStored<'grid' | 'list'>('look-files', 'grid');
  const [most, setMost] = useState(MANY);
  const scroller = useScroll('assets');

  const { query, filter, order } = now;
  const live = [...files.values()].filter((f) => !f.binned);
  /** Every kind, to say on each button how many it would show. */
  const fit = listed(files, docs, { ...now, filter: { ...filter, kind: undefined } });
  const counts = perKind(fit);
  const shown = filter.kind ? fit.filter((f) => kindOf(f) === filter.kind) : fit;
  const times = timesUsed(docs);
  const narrow = (part: FileFilter) => view.set({ ...now, filter: { ...filter, ...part } });
  const add = () => choose(onAdd);

  const more = (file: Asset) => (
    <Menu
      label={`More for ${file.name}`}
      className={`btn ghost icon ${phone ? '' : 'sm'}`}
      items={[
        { text: 'Put in a document', icon: 'file-text', pick: () => onUse(file) },
        { text: 'Download', icon: 'download', pick: () => hand(file.file, file.name) },
        ...fileMenu(file, onOpen, onBin),
      ]}
    >
      <Icon name="ellipsis" />
    </Menu>
  );
  const kind = (id: FileKind | undefined, name: string, n: number) => (
    <button key={name} type="button" className="btn outline" aria-pressed={filter.kind === id} onClick={() => narrow({ kind: id })}>
      {id && <KindMark kind={id} />}
      {name}
      <span className="num">{n}</span>
    </button>
  );
  const chip = (name: string, by: string, icon: Parameters<typeof Filter>[0]['icon'], part: keyof FileFilter, value: string | undefined, items: MenuItem[]) =>
    items.length > 0 && <Filter key={part} name={name} by={by} icon={icon} value={value} items={items} onClear={() => narrow({ [part]: undefined })} />;

  const words = [...new Set(live.flatMap((f) => f.words ?? []))].sort((a, b) => a.localeCompare(b));
  const licensed = new Set(live.map((f) => f.licence));
  const users = [...docs.values()].filter((d) => !d.binned && filesIn(d).size).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const facts = filter.facts ?? {};
  const chips = (
    <>
      {chip(
        'Added',
        'when it was added',
        'calendar',
        'added',
        filter.added && spanNames[filter.added],
        (Object.keys(spanNames) as Span[]).map((added) => ({ text: spanNames[added].replace('l', 'L'), icon: 'calendar', pick: () => narrow({ added }) })),
      )}
      {chip('Keyword', 'keyword', 'tag', 'word', filter.word, words.map((word) => ({ text: word, icon: 'tag', pick: () => narrow({ word }) })))}
      {chip(
        'Licence',
        'licence',
        'copyright',
        'licence',
        filter.licence && licences[filter.licence],
        Object.keys(licences)
          .filter((l) => licensed.has(l))
          .map((licence) => ({ text: licences[licence], small: licence, pick: () => narrow({ licence }) })),
      )}
      {chip(
        'Used in',
        'where it is used',
        'file-text',
        'used',
        filter.used && (filter.used === 'none' ? 'no document' : docs.has(filter.used) ? nameOf(docs.get(filter.used)!) : 'a deleted document'),
        [
          ...users.map((d): MenuItem => ({ text: nameOf(d), icon: 'file-text', pick: () => narrow({ used: d.id }) })),
          ...(live.some((f) => !times.has(f.id)) ? [...(users.length ? ['line' as const] : []), { text: 'No document', pick: () => narrow({ used: 'none' }) }] : []),
        ],
      )}
      {askable(live, facts).map((fact) => (
        <FactFilter key={`fact ${fact.name}`} {...fact} value={facts[fact.name]} onPick={(way) => narrow({ facts: { ...facts, [fact.name]: way } })} />
      ))}
    </>
  );
  const orderName = orderNames.find(([id]) => id === order)![1];
  const sort = (
    <Menu
      label={`Order: ${orderName}`}
      className="btn ghost"
      items={orderNames.map(([id, text]) => ({ text, on: id === order, pick: () => view.set({ ...now, order: id }) }))}
    >
      <Icon name="arrow-down-wide-narrow" />
      {orderName}
    </Menu>
  );
  const sorts = (
    <div className={phone ? 'sorts' : 'row sorts'} role="group" aria-label="Kind">
      {kind(undefined, 'All', fit.length)}
      {kinds.filter((k) => counts.has(k) || filter.kind === k).map((k) => kind(k, fileKinds[k].name, counts.get(k) ?? 0))}
      {phone && live.length > 1 && (
        <>
          <span className="vsep" />
          {chips}
          {sort}
        </>
      )}
    </div>
  );
  const find = (
    <label className={phone ? 'input ph-find' : 'input'}>
      <Icon name="search" size={phone ? 18 : 16} />
      <input
        type="search"
        aria-label="Search files"
        placeholder={phone && live.length ? `Search ${count(live.length, 'file')}` : 'Search files'}
        value={query}
        onChange={(e) => view.set({ ...now, query: e.target.value })}
      />
    </label>
  );

  const body = !live.length ? (
    <button type="button" className="more-f none-yet" onClick={add}>
      <span className="row" aria-hidden="true">
        {kinds.slice(0, 6).map((k) => (
          <KindMark key={k} kind={k} big />
        ))}
      </span>
      <span>
        <b className="h">Add your first files</b>
        {phone ? '' : 'Or drop them here. '}Pictures and files you put in a document come here by themselves.
      </span>
    </button>
  ) : (
    <>
      {!phone && (
        <div className="seek">
          {find}
          <div className="row">{chips}</div>
          <div className="row tools-r">
            {sort}
            <Segmented
              label="Layout"
              className="only"
              value={look}
              onPick={setLook}
              options={[
                { value: 'grid', name: 'Grid', icon: 'layout-grid' },
                { value: 'list', name: 'List', icon: 'rows-3' },
              ]}
            />
          </div>
        </div>
      )}
      {sorts}
      {!shown.length ? (
        <p className="empty">
          <span className="grow">No file fits all of that.</span>
          <button type="button" className="btn outline sm" onClick={() => view.set({ query: '', filter: {}, order })}>
            Show all files
          </button>
        </p>
      ) : phone || look === 'grid' ? (
        <div className="docs few">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.slice(0, most).map((file) => (
              <Card
                key={file.id}
                file={file}
                line={
                  <>
                    <span>{sizeOf(file.file.size)}</span>
                    <Uses times={times.get(file.id) ?? 0} />
                  </>
                }
                more={more(file)}
              />
            ))}
          </AnimatePresence>
          {!phone && shown.length <= most && (
            <button type="button" className="more-f" onClick={add}>
              <Icon name="upload" size={24} />
              <span>
                <b>Add files</b>
                <small>or drop them here</small>
              </span>
            </button>
          )}
        </div>
      ) : (
        <table className="t l of-files">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Kind</th>
              <th scope="col">Size</th>
              <th scope="col" className="w-t">
                Added
              </th>
              <th scope="col">Used in</th>
              <th scope="col" className="w-m">
                <span className="said-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.slice(0, most).map((file) => (
              <tr key={file.id}>
                <td>
                  <span className="l-n">
                    <KindMark kind={kindOf(file)} />
                    <a href={to.asset(file.id)}>
                      <b className="cut" dir="auto" lang={langOf(file.name)}>
                        {file.name}
                      </b>
                    </a>
                  </span>
                </td>
                <td>{sayKind(file)}</td>
                <td className="num">{sizeOf(file.file.size)}</td>
                <td className="w-t">{ago(file.added).replace(/^on /, '')}</td>
                <td>
                  <Uses times={times.get(file.id) ?? 0} />
                </td>
                <td className="w-m">{more(file)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {shown.length > most && (
        <button type="button" className="btn outline rest" onClick={() => setMost(Infinity)}>
          Show all {count(shown.length, 'file')}
        </button>
      )}
    </>
  );

  if (phone)
    return (
      <>
        <header className={`ph-bar ${strip('violet')}`}>
          <Sign hue={space.hue} />
          {workspace}
          {account}
        </header>
        <main tabIndex={-1} ref={scroller} className="ph-s ph-files">
          <div className={`ph-top ${strip('violet')}`}>
            <div className="h-line">
              <h1 className="h">Assets</h1>
              <button type="button" className="btn outline" onClick={add}>
                <Icon name="upload" />
                Add files
              </button>
            </div>
            {live.length > 0 && find}
          </div>
          {body}
        </main>
      </>
    );

  return (
    <>
      <header className="bar two">
        <div>
          {toggle}
          <nav className="crumb" aria-label="Location">
            <b>Assets</b>
          </nav>
        </div>
      </header>
      <main tabIndex={-1} ref={scroller} className="home">
        <div className="wrap">
          <section className={strip('violet')}>
            <span className="crest">
              <Icon name="images" size={24} />
            </span>
            <div className="grow">
              <h1 className="h">Assets</h1>
              <p>
                Every picture and file you use
                {live.length ? `. ${count(live.length, 'file')}, ${sizeOf(live.reduce((sum, f) => sum + f.file.size, 0))}, ` : ', '}
                kept in this browser.
              </p>
            </div>
            <button type="button" className="btn outline" onClick={add}>
              <Icon name="upload" />
              Add files
            </button>
          </section>
          {body}
        </div>
      </main>
    </>
  );
}
