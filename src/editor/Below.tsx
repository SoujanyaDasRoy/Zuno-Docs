import { useMemo, type ComponentType } from 'react';
import { createDoc, nameOf, useLibrary } from '../library/library.ts';
import { linkedFrom, to } from '../library/links.ts';
import { childrenOf, folderOf } from '../library/places.ts';
import { count, langOf } from '../library/text.ts';
import type { Doc } from '../library/types.ts';
import { Icon } from '../ui/Icon.tsx';

/** Draws the top of a document, small. */
export type Look = ComponentType<{ doc: Doc }>;

/** Under the text: the pages inside this document, and the documents that link to it. Only if there are any. */
export function Below({ doc, hue, Preview }: { doc: Doc; hue: string; Preview: Look }) {
  const all = useLibrary((l) => l);
  // In the Recycle Bin, the ones that went there with it. They come back together.
  const pages = childrenOf(doc.id, all.docs).filter((d) => d.binned === doc.binned);
  const from = useMemo(() => linkedFrom(doc, all.docs), [doc.id, all.docs]);
  if (!pages.length && !from.length) return null;
  return (
    <section className="below" aria-label="Under the document">
      {pages.length > 0 && (
        <>
          <h2>Pages inside</h2>
          <div className="docs">
            {pages.map((page) => {
              const name = nameOf(page);
              const lang = langOf(name);
              return (
                <article key={page.id} className={`doc c-${hue}`}>
                  <span className="mat graph" />
                  <a href={to.doc(page.id)}>
                    <span className="doc-p">
                      <span className="pp">
                        <Preview doc={page} />
                      </span>
                    </span>
                    <span className="doc-m">
                      <b className="cut" dir="auto" lang={lang}>
                        {name}
                      </b>
                    </span>
                  </a>
                </article>
              );
            })}
            {!doc.binned && (
              <button type="button" className="more-f" onClick={() => (location.hash = to.doc(createDoc({ parent: doc.id }).id))}>
                <Icon name="file-plus" size={22} />
                <b>New page inside</b>
              </button>
            )}
          </div>
        </>
      )}
      {from.length > 0 && (
        <>
          <h2>Linked from {count(from.length, 'document')}</h2>
          <div className="froms">
            {from.map(({ doc: other, line: [before, link, after] }) => (
              <a key={other.id} href={to.doc(other.id)}>
                <span className={`tile c-${folderOf(other, all)?.hue ?? 'grey'}`}>
                  <Icon name="file-text" />
                </span>
                <span className="grow">
                  <b className="cut" dir="auto" lang={langOf(nameOf(other))}>
                    {nameOf(other)}
                  </b>
                  <small dir="auto" lang={langOf(before + link + after)}>
                    {before}
                    <mark className={`c-${hue}`}>{link}</mark>
                    {after}
                  </small>
                </span>
                <Icon name="chevron-right" size={14} />
              </a>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
