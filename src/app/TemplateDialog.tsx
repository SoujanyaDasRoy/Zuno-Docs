import { useState, type FormEvent } from 'react';
import { createDoc, save, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf, rename } from '../library/places.ts';
import { toTemplate } from '../library/templates.ts';
import type { Doc } from '../library/types.ts';
import { FolderMark } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Menu, type MenuItem } from '../ui/Menu.tsx';
import { first, Modal } from '../ui/Modal.tsx';
import { shared } from '../ui/shared.ts';
import { toast } from '../ui/Toast.tsx';
import { go } from './route.ts';

const naming = shared<string | null>(null);
/** Makes a template of a document, after asking for its name and folder. For a template, it asks for new ones. */
export const nameTemplate = (doc: Doc) => naming.set(doc.id);

export function TemplateDialog({ phone }: { phone: boolean }) {
  const id = naming.use();
  const doc = useLibrary((l) => l.docs.get(id ?? ''));
  const close = () => naming.set(null);
  const title = doc?.template ? 'Rename this template' : 'Save as a template';
  return (
    <Modal open={!!doc} onClose={close} label={title} className="dlg" sheet={phone}>
      {doc && <Form doc={doc} title={title} onClose={close} />}
    </Modal>
  );
}

function Form({ doc, title, onClose }: { doc: Doc; title: string; onClose: () => void }) {
  const all = useLibrary((l) => l);
  const [name, setName] = useState(doc.template?.name ?? doc.title);
  const [into, setInto] = useState(folderOf(doc, all)?.id ?? null);
  const [wrong, setWrong] = useState(false);
  const folder = all.folders.find((f) => f.id === into);

  const inside = (parent: string | null, deep: number): MenuItem[] =>
    all.folders
      .filter((f) => f.parent === parent)
      .flatMap((f) => [
        {
          text: f.name,
          front: (
            <span style={{ marginInlineStart: deep * 20 }}>
              <FolderMark hue={f.hue} solid />
            </span>
          ),
          on: f.id === into,
          pick: () => setInto(f.id),
        },
        ...inside(f.id, deep + 1),
      ]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const called = name.trim();
    if (!called) {
      setWrong(true);
      return e.currentTarget.querySelector('input')!.focus();
    }
    onClose();
    if (doc.template) return save(doc.id, { ...rename(doc, called), template: { name: called, into } });
    const made = createDoc(toTemplate(doc, called, into));
    toast(`“${called}” is with your templates`, 'Change it', () => go(to.doc(made.id)));
  };

  return (
    <form onSubmit={submit}>
      <h2>{title}</h2>
      <label className="fld">
        <span>Name</span>
        <span className={`input ${wrong ? 'wrong' : ''}`}>
          <input
            ref={first}
            value={name}
            maxLength={120}
            autoComplete="off"
            dir="auto"
            aria-invalid={wrong}
            aria-describedby="wrong"
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              setName(e.target.value);
              setWrong(false);
            }}
          />
        </span>
      </label>
      <div id="wrong" role="alert">
        {wrong && (
          <p className="say">
            <Icon name="circle-alert" />
            Give the template a name first.
          </p>
        )}
      </div>
      <div className="fld">
        <span>New documents go into</span>
        <Menu
          label={`New documents go into: ${folder?.name ?? 'no folder'}`}
          className="input"
          align="start"
          items={[...inside(null, 0), 'line', { text: 'Not inside a folder', icon: 'x', on: !folder, pick: () => setInto(null) }]}
        >
          {folder ? <FolderMark hue={folder.hue} solid /> : <Icon name="x" />}
          <span className="grow cut" dir="auto">
            {folder?.name ?? 'Not inside a folder'}
          </span>
          <Icon name="chevrons-up-down" />
        </Menu>
      </div>
      {!doc.template && <p className="mut dlg-t">Its comments and old versions stay here.</p>}
      <div className="row dlg-b">
        <button type="button" className="btn outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          Save
        </button>
      </div>
    </form>
  );
}
