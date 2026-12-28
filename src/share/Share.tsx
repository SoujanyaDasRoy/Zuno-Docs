import { nameOf, useLibrary } from '../library/library.ts';
import { me } from '../library/people.ts';
import { folderOf } from '../library/places.ts';
import type { Doc } from '../library/types.ts';
import { Avatar } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Modal } from '../ui/Modal.tsx';
import './share.css';

/** The approved design, switched off. Sharing needs Zuno's server and accounts, which don't exist yet, so nothing here pretends to work. */
export function Share({ doc, onClose, phone }: { doc: Doc | null; onClose: () => void; phone: boolean }) {
  const folder = useLibrary((l) => folderOf(doc ?? undefined, l));
  const you = useLibrary((l) => l.people[me]);
  return (
    <Modal open={!!doc} onClose={onClose} label="Share this document" className="share" sheet={phone}>
      <div className={`share-t graph c-${folder?.hue ?? 'grey'}`}>
        <h2 className="cut" dir="auto">
          Share “{doc && nameOf(doc)}”
        </h2>
        <button type="button" className="btn ghost sm icon" aria-label="Close" onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      <p className="notice">
        <Icon name="info" />
        <span>
          <b>Sharing isn’t connected yet.</b> It needs accounts and Zuno’s server, which come later. This is how it will look.
        </span>
      </p>
      <fieldset disabled>
        <div className="row tight">
          <div className="input grow">
            <input type="email" aria-label="Email address to invite" placeholder="Add people by email" />
          </div>
          <button type="button" className="btn primary">
            Invite
          </button>
        </div>
        <div className="person">
          <Avatar {...you} size={32} />
          <div className="grow">
            <span>{you.name}</span>
            <small>You</small>
          </div>
          <span className="mut">Owner</span>
        </div>
        <div className="hr" />
        <div className="person">
          <span className="tile c-blue">
            <Icon name="globe" />
          </span>
          <div className="grow">
            <span>Anyone with the link</span>
            <small>Can view, with no account</small>
          </div>
          <input className="switch" type="checkbox" role="switch" aria-label="Anyone with the link can view" />
        </div>
        <div className="person">
          <span className="tile c-pink">
            <Icon name="message-square" />
          </span>
          <div className="grow">
            <span>Guests can comment</span>
            <small>They can never edit</small>
          </div>
          <input className="switch" type="checkbox" role="switch" aria-label="Guests can comment" />
        </div>
      </fieldset>
      <p className="kept">
        <Icon name="hard-drive" />
        <span>The document stays in your storage. While people have it open it passes through Zuno, and Zuno never keeps a copy.</span>
      </p>
    </Modal>
  );
}
