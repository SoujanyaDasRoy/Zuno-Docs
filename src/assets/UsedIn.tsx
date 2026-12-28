import type { usedIn } from '../library/files.ts';
import { nameOf, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { folderOf } from '../library/places.ts';
import { count, langOf } from '../library/text.ts';
import { KEPT_DAYS } from '../library/when.ts';
import { Icon } from '../ui/Icon.tsx';

type Places = ReturnType<typeof usedIn>;

/** The documents that show a file, each with the heading it stands under. */
export function UsedIn({ places }: { places: Places }) {
  const all = useLibrary((l) => l);
  return places.map(({ doc, under }) => (
    <a key={doc.id} className="at-doc" href={to.doc(doc.id)}>
      <span className={`tile c-${folderOf(doc, all)?.hue ?? 'grey'}`}>
        <Icon name={doc.template ? 'layout-template' : 'file-text'} />
      </span>
      <span className="grow">
        <b className="cut" dir="auto" lang={langOf(nameOf(doc))}>
          {nameOf(doc)}
        </b>
        {(under || doc.template) && (
          <small className="cut" dir="auto" lang={langOf(under)}>
            {under || 'Template'}
          </small>
        )}
      </span>
      <Icon name="chevron-right" />
    </a>
  ));
}

/** For the question before a file goes to the Recycle Bin: who would miss it. */
export const stillShown = (places: Places) => (
  <>
    <p>
      {places.length === 1 ? 'One document still shows it.' : `${count(places.length, 'document')} still show it.`} You have {KEPT_DAYS} days to put it
      back.
    </p>
    <div className="still-in">
      <UsedIn places={places} />
    </div>
  </>
);
