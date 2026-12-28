import { useState, type ReactNode } from 'react';
import { nameOf, useLibrary } from '../library/library.ts';
import { folderOf } from '../library/places.ts';
import { fromTemplate } from '../library/templates.ts';
import { langOf } from '../library/text.ts';
import type { Doc, Hue } from '../library/types.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Menu } from '../ui/Menu.tsx';
import { Modal } from '../ui/Modal.tsx';
import { Preview } from './Preview.tsx';
import { templates } from './templates.ts';
import './home.css';

type Props = {
  phone: boolean;
  onNew: (from: Partial<Doc>) => void;
  /** Asks which document is already right. */
  onMake: () => void;
  onRename: (doc: Doc) => void;
  onChange: (doc: Doc) => void;
  onCopy: (doc: Doc) => void;
  onBin: (doc: Doc) => void;
};

/** Every template, yours first. Pressing one makes a new document of it. */
export const Templates = ({ open, onClose, ...rest }: Props & { open: boolean; onClose: () => void }) => (
  <Modal open={open} onClose={onClose} label="Start from a template" className="tpls" sheet={rest.phone}>
    <header>
      <h2>Start from a template</h2>
      <button type="button" className="btn ghost icon" aria-label="Close" title="Close" onClick={onClose}>
        <Icon name="x" size={rest.phone ? 20 : 16} />
      </button>
    </header>
    <Both {...rest} />
  </Modal>
);

function Both({ phone, onNew, onMake, onRename, onChange, onCopy, onBin }: Props) {
  const all = useLibrary((l) => l);
  const [ready] = useState(() => templates.map((t) => ({ ...t, doc: t.make() })));
  const own = [...all.docs.values()].filter((d) => d.template && !d.binned).sort((a, b) => a.created - b.created);

  return (
    <>
      <h3>Yours</h3>
      <div className="docs">
        {own.map((doc) => {
          const folder = folderOf(doc, all);
          return (
            <Card
              key={doc.id}
              hue={folder?.hue ?? 'grey'}
              tab={folder && { icon: 'folder', text: folder.name }}
              doc={doc}
              name={nameOf(doc)}
              small={folder ? `${phone ? 'In' : 'Goes into'} ${folder.name}` : 'Not inside a folder'}
              onPick={() => onNew(fromTemplate(doc, all))}
              more={
                <Menu
                  label={`More for ${nameOf(doc)}`}
                  className={`btn ghost icon ${phone ? '' : 'sm'}`}
                  items={[
                    { text: 'Rename', icon: 'pencil', pick: () => onRename(doc) },
                    { text: 'Change it', icon: 'square-pen', pick: () => onChange(doc) },
                    { text: 'Make a copy', icon: 'copy', pick: () => onCopy(doc) },
                    'line',
                    { text: 'Delete', icon: 'trash-2', red: true, pick: () => onBin(doc) },
                  ]}
                >
                  <Icon name="ellipsis" size={phone ? 20 : 16} />
                </Menu>
              }
            />
          );
        })}
        <button type="button" className="more-f" onClick={onMake}>
          <Icon name="layout-template" size={22} />
          <span>
            <b>Make your own</b>
            <small>{phone ? 'From a document' : 'Pick a document that is already right'}</small>
          </span>
        </button>
      </div>
      <h3>Ready-made</h3>
      <div className="docs">
        {ready.map(({ name, about, hue, icon, tab = name, doc }) => (
          <Card key={name} hue={hue} tab={{ icon, text: tab }} doc={doc} name={name} small={about} onPick={() => onNew(doc)} />
        ))}
      </div>
    </>
  );
}

type CardProps = {
  hue: Hue;
  tab?: { icon: IconName; text: string };
  doc: Pick<Doc, 'title' | 'body'>;
  name: string;
  small: string;
  onPick: () => void;
  more?: ReactNode;
};
const Card = ({ hue, tab, doc, name, small, onPick, more }: CardProps) => (
  <article className={`doc c-${hue} ${more ? 'has-x' : ''}`}>
    <span className="mat graph" />
    <button type="button" onClick={onPick}>
      <span className="doc-p" aria-hidden="true">
        <span className={`pp ${langOf(doc.title) ? 'rtl' : ''}`}>
          {tab && (
            <span className="tab">
              <Icon name={tab.icon} size={14} />
              {tab.text}
            </span>
          )}
          <Preview doc={doc} />
        </span>
      </span>
      <span className="doc-m">
        <span className="grow">
          <b className="cut" dir="auto" lang={langOf(name)}>
            {name}
          </b>
          <small className="cut">{small}</small>
        </span>
      </span>
    </button>
    {more && <span className="doc-x">{more}</span>}
  </article>
);
