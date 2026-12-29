import { useRef } from 'react';
import { providers } from '../library/auth.ts';
import { changeYou, useLibrary } from '../library/library.ts';
import { me } from '../library/people.ts';
import { Avatar, hueNames, Hues } from '../ui/bits.tsx';
import { Icon } from '../ui/Icon.tsx';
import { toast } from '../ui/Toast.tsx';
import { NameField } from './NameField.tsx';

const SIDE = 192;

/** The middle of a picture, as a small square written out as text. */
async function square(file: File) {
  const picture = new Image();
  picture.src = URL.createObjectURL(file);
  try {
    await picture.decode();
    const { naturalWidth: w, naturalHeight: h } = picture;
    const side = Math.min(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    canvas.getContext('2d')!.drawImage(picture, (w - side) / 2, (h - side) / 2, side, side, 0, 0, SIDE, SIDE);
    return canvas.toDataURL('image/webp', 0.85);
  } finally {
    URL.revokeObjectURL(picture.src);
  }
}

export function You() {
  const you = useLibrary((l) => l.people[me]);
  const account = useLibrary((l) => l.account);
  const file = useRef<HTMLInputElement>(null);
  const choose = async (picked: File) => {
    try {
      changeYou({ picture: await square(picked) });
    } catch {
      toast(`Zuno couldn’t read “${picked.name}”. Try a JPEG or PNG picture.`);
    }
  };

  return (
    <div className="set">
      <div>
        <NameField
          label="Your name"
          about="People see it on your comments, and next to what you change."
          value={you.name}
          onSave={(name) => changeYou({ name })}
        />
        <div className="field">
          <h2>Your picture</h2>
          <div className="row wide-gap">
            <Avatar {...you} size={64} />
            <button type="button" className="btn outline" onClick={() => file.current!.click()}>
              <Icon name="image" />
              {you.picture ? 'Choose another picture' : 'Choose a picture'}
            </button>
            {account?.picture && you.picture !== account.picture && (
              <button type="button" className="btn outline" onClick={() => changeYou({ picture: undefined })}>
                Use your {providers[account.provider]} picture
              </button>
            )}
            {you.picture && (
              <button type="button" className="btn outline" onClick={() => changeYou({ picture: '' })}>
                Use your initials
              </button>
            )}
          </div>
          {!you.picture && you.initials && <small>Or keep your initials.</small>}
          <input
            ref={file}
            type="file"
            hidden
            accept="image/*"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = '';
              if (picked) void choose(picked);
            }}
          />
        </div>
        <div className="field">
          <h2>
            Your colour <span className="mut">{hueNames[you.hue]}</span>
          </h2>
          <Hues
            label="Your colour"
            value={you.hue}
            onPick={(hue) => changeYou({ hue })}
            mark={(hue) => <Avatar initials={you.initials} hue={hue} size={32} />}
          />
        </div>
      </div>
      <figure className={`show graph c-${you.hue}`} aria-label="How other people see you">
        <div className="slip tilt">
          <b className="h">Night reading room</b>
          <p>
            The lamps go on at eight. Bring a book, or borrow one
            <span className="caret">
              <i dir="auto">{you.name.split(/\s/)[0]}</i>
            </span>
          </p>
        </div>
        <div className="msg">
          <Avatar {...you} size={28} />
          <div>
            <header>
              <b dir="auto">{you.name}</b>
              <small>Just now</small>
            </header>
            <p>Can we keep the big table free?</p>
          </div>
        </div>
      </figure>
    </div>
  );
}
