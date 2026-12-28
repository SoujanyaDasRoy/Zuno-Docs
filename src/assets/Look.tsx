import { useEffect, useState, type ReactNode } from 'react';
import { kindOf, opensAs, startOf, viewType, type Asset } from '../library/files.ts';
import { langOf } from '../library/text.ts';
import { clock } from '../ui/clock.ts';
import { Disc } from '../ui/FileArt.tsx';
import { Icon } from '../ui/Icon.tsx';
import type { Player } from '../ui/player.ts';
import { PlayButton, Speed, Track } from '../ui/Player.tsx';
import { Art } from './Card.tsx';

/** What the browser finds in a picture or a film when it opens it. `bad` means that it can't open it. */
export type Found = { wide?: number; high?: number; long?: number; bad?: boolean };

/** An address for the file, in the only type it may be opened as. */
export function useAddress({ id, name, file }: Asset) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(file.slice(0, file.size, viewType({ name, file }) ?? file.type));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [id]);
  return url;
}

type Props = { file: Asset; url: string; found: Found; onFound: (found: Found) => void; onOpen?: (file: Asset) => void; player: Player };
/** One file, big: a picture, a film, a record you can play, the pages of a PDF, or how a text starts. */
export function Look({ file, url, found, onFound, onOpen, player }: Props) {
  const kind = kindOf(file);
  const [text, setText] = useState<string>();
  useEffect(() => {
    let here = true;
    if (['word', 'sheet', 'other'].includes(kind)) void startOf(file.file).then((start) => here && setText(start));
    return () => {
      here = false;
    };
  }, [file.id]);
  const bad = () => onFound({ bad: true });
  const art = (say?: ReactNode) => (
    <>
      <span className="file big">
        <Art file={file} />
      </span>
      {say && <p className="cant">{say}</p>}
    </>
  );

  if (kind === 'picture' && !found.bad)
    return (
      <span className="shot">
        {url && (
          <img
            src={url}
            alt={file.about ?? file.name}
            onError={bad}
            // A drawing has no size of its own: browsers make one up.
            onLoad={({ currentTarget: { naturalWidth: wide, naturalHeight: high } }) =>
              onFound(file.file.type === 'image/svg+xml' ? {} : { wide, high })
            }
          />
        )}
      </span>
    );
  if (kind === 'picture') return art('This browser can’t show this kind of picture. You can still use it and download it.');
  if (kind === 'video' && !found.bad)
    return (
      <span className="reel">
        <video
          src={url || undefined}
          controls
          playsInline
          preload="metadata"
          aria-label={file.about ?? file.name}
          onError={bad}
          onLoadedMetadata={({ currentTarget: { videoWidth: wide, videoHeight: high, duration: long } }) => onFound(wide ? { wide, high, long } : { bad: true })}
        />
      </span>
    );
  if (kind === 'video') return art('This browser can’t play this kind of video. You can still use it and download it.');
  if (kind === 'sound')
    return (
      <div className="play">
        <Disc on={player.on}>
          <b dir="auto" lang={langOf(file.name)}>
            {file.name.replace(/\.\w{1,5}$/, '')}
          </b>
        </Disc>
        {player.broken ? (
          <p className="cant">This browser can’t play this kind of sound. You can still use it and download it.</p>
        ) : (
          <div className="play-r">
            <PlayButton on={player.on} onClick={player.flip} />
            <span className="grow">
              <Track {...player} />
              <span className="ends num">
                <span>{clock(player.at)}</span>
                <span>{clock(player.long)}</span>
              </span>
            </span>
            <Speed {...player} />
          </div>
        )}
      </div>
    );
  if (kind === 'pdf' && navigator.pdfViewerEnabled) return url && <iframe className="leaves-of" title={file.name} src={url} />;
  if (text)
    return (
      <pre className="starts" tabIndex={0} aria-label={`How ${file.name} starts`} dir="auto">
        {text}
        {file.file.size > 4000 && <span className="mut">{'\n\n…'}</span>}
      </pre>
    );
  if (opensAs(file) && onOpen)
    return art(
      <>
        To read it and write in it here, make a document from it. The file stays as it is.
        <button type="button" className="btn outline" onClick={() => onOpen(file)}>
          <Icon name="file-plus" />
          Make a document from it
        </button>
      </>,
    );
  return art(kind === 'pdf' ? undefined : 'Zuno can’t look inside this kind of file. Download it to open it in another program.');
}
