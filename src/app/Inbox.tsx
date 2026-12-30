import type { ReactNode } from 'react';
import { nameOf, twinOf, useLibrary } from '../library/library.ts';
import { to } from '../library/links.ts';
import { langOf } from '../library/text.ts';
import { ago } from '../library/when.ts';
import { Icon } from '../ui/Icon.tsx';
import { Scene } from '../ui/Walker.tsx';

/** What waits for you. For now that is only a document with two versions. Replies and invitations need sharing first. */
export function Inbox({ bar }: { bar: ReactNode }) {
  const docs = useLibrary((l) => l.docs);
  const waiting = [...docs.values()].filter((d) => d.twin && !d.binned && twinOf(d, docs)).sort((a, b) => b.edited - a.edited);
  return (
    <>
      {bar}
      {waiting.length ? (
        <main className="inbox" tabIndex={-1}>
          <h1 className="h">Inbox</h1>
          <ul>
            {waiting.map((d) => (
              <li key={d.id}>
                <a href={to.compare(d.id)}>
                  <span className="tile c-orange">
                    <Icon name="columns-2" size={20} />
                  </span>
                  <span className="grow">
                    <b className="cut" dir="auto" lang={langOf(nameOf(d))}>
                      {nameOf(d)}
                    </b>
                    <small>There are two versions. Choose what to keep. Changed {ago(d.edited)}.</small>
                  </span>
                  <Icon name="chevron-right" />
                </a>
              </li>
            ))}
          </ul>
        </main>
      ) : (
        <main className="lost" tabIndex={-1}>
          <Scene hue="blue">
            <rect className="w-ink" x="148" y="170" width="14" height="88" />
            <path className="w-tab" d="M84 176v-58a36 36 0 0 1 36-36h84a36 36 0 0 1 36 36v58z" />
            <path className="w-door" d="M96 164v-46a24 24 0 0 1 48 0v46z" />
            <path className="w-flag" d="M206 112V62h30v18h-22v32z" />
          </Scene>
          <h1 className="h">Nothing is waiting for you</h1>
          <p>If a document ever has two versions, you choose between them here. Replies and invitations will come here too, once you can share documents.</p>
        </main>
      )}
    </>
  );
}
