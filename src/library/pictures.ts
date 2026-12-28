import { useEffect, useState } from 'react';
import { readOne } from './disk.ts';
import { endFor, kindOf, type Asset } from './files.ts';
import { addFile, eraseFile } from './library.ts';
import { count, sizeOf } from './text.ts';
import type { Piece } from './types.ts';

/** Pictures and other files as addresses: documents say "picture:" and the id of a file, whatever kind of file it is. */

const urls = new Map<string, Promise<string>>();

/** Keeps files on this device. `problem` says what went wrong with the ones it couldn't keep. */
export async function keepFiles(files: File[]) {
  const kept: Asset[] = [];
  const problems: string[] = [];
  for (const file of files)
    try {
      const { quota, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
      if (quota && file.size > quota - usage)
        problems.push(`“${file.name}” is ${sizeOf(file.size)}. This browser has room for ${sizeOf(Math.max(0, quota - usage))}.`);
      // A folder looks like a file until you read it.
      else if (await file.slice(0, 1).arrayBuffer().catch(() => undefined)) kept.push(await addFile(file, file.name));
      else problems.push(`Zuno couldn’t read “${file.name}”. If it is a folder, add the files in it.`);
    } catch (error) {
      console.error(error);
      problems.push(`“${file.name}” could not be saved in this browser. It may be out of space.`);
    }
  const more = problems.length - 1;
  return { kept, problem: problems[0] && problems[0] + (more ? ` ${count(more, 'other file')} couldn’t be added either.` : '') };
}

/** Whether this browser can show a picture or play a film. Some kinds it can't, and some files are damaged. */
const opens = (file: Blob, film: boolean) =>
  new Promise<boolean>((done) => {
    const el = film ? document.createElement('video') : new Image();
    const url = URL.createObjectURL(file);
    const answer = (yes: boolean) => () => {
      URL.revokeObjectURL(url);
      done(yes);
    };
    el.onerror = answer(false);
    el.onload = answer(true);
    // It can also have found only the sound.
    if (el instanceof HTMLVideoElement) el.onloadedmetadata = () => answer(el.videoWidth > 0)();
    el.src = url;
  });

/** A file as a piece of a document. Pictures and films stand there as they are, with room for words under them. Anything else is on a card. */
export async function pieceFor(kept: Asset): Promise<Piece> {
  const { id, name, file, about } = kept;
  const src = `picture:${id}`;
  const kind = kindOf(kept);
  return (kind === 'picture' || kind === 'video') && (await opens(file, kind === 'video'))
    ? { type: 'figure', attrs: { src, alt: about || name.replace(/\.[^.]+$/, '') } }
    : { type: 'file', attrs: { src, name } };
}

/** Turns an address from a document into one the browser can show, or an empty text if the picture is gone. */
export function showPicture(address: string): Promise<string> {
  if (!address.startsWith('picture:')) return Promise.resolve(address);
  let url = urls.get(address);
  if (!url) {
    // The ending says that it is a drawing, as it does in the address of a file. Browsers don't mind it.
    url = readOne<Asset>('pictures', address.slice(8)).then((p) =>
      p ? URL.createObjectURL(p.file) + (p.file.type === 'image/svg+xml' ? '#.svg' : '') : '',
    );
    urls.set(address, url);
  }
  return url;
}

/** The same for a component. Empty until it is ready, too. */
export function useShown(address: string) {
  const [shown, setShown] = useState({ address: '', url: '' });
  useEffect(() => {
    let here = true;
    void showPicture(address).then((url) => here && setShown({ address, url }));
    return () => {
      here = false;
    };
  }, [address]);
  return shown.address === address ? shown.url : '';
}

export const read = async (address: string) => (await fetch(address)).blob();
/** A file as an address that holds all of it. */
export const asText = (file: Blob) =>
  new Promise<string>((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result as string);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  });

export const figuresIn = (piece: Piece): Piece[] => (piece.type === 'figure' ? [piece] : (piece.content ?? []).flatMap(figuresIn));

/**
 * Keeps the pictures from inside a file in Assets, and gives the text their addresses there. `inside` are the ones it calls "new:0", "new:1"
 * and so on. Left in the text, a photo is a line of millions of letters, saved again at every change. If they don't all fit, none stays.
 */
export async function keepInside(body: Piece, inside: Blob[], name: string): Promise<Piece> {
  const kept = new Map<string, Asset>();
  const put = new Map<Piece, Piece[]>();
  try {
    for (const figure of figuresIn(body)) {
      const src = String(figure.attrs?.src);
      const file = src.startsWith('new:') ? inside[Number(src.slice(4))] : src.startsWith('data:') && (await read(src).catch(() => undefined));
      if (!file) continue;
      const asset = kept.get(src) ?? (await addFile(file, `${name}, picture ${kept.size + 1}.${endFor(file.type)}`));
      kept.set(src, asset);
      const piece = await pieceFor(asset);
      // Word has kinds of pictures that browsers can't show. Those go on a card, and their caption under it.
      const caption = figure.content?.length ? [{ type: 'paragraph', content: figure.content }] : [];
      put.set(figure, piece.type === 'figure' ? [{ ...figure, attrs: { ...figure.attrs, src: piece.attrs!.src } }] : [piece, ...caption]);
    }
  } catch (error) {
    await Promise.all([...kept.values()].map(({ id }) => eraseFile(id)));
    throw error;
  }
  const swap = (piece: Piece): Piece[] => put.get(piece) ?? [piece.content ? { ...piece, content: piece.content.flatMap(swap) } : piece];
  return swap(body)[0];
}
