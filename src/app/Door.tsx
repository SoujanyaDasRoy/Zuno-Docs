import { useEffect } from 'react';
import { useLibrary } from '../library/library.ts';
import { count } from '../library/text.ts';
import { Icon } from '../ui/Icon.tsx';
import { Toaster } from '../ui/Toast.tsx';
import { downloadAll } from './actions.ts';
import { Scene } from '../ui/Walker.tsx';

/**
 * Zuno while nobody is signed in. The documents in this browser belong to the person using it, so they can always
 * be downloaded from here. This only keeps the screens closed: the documents themselves are not locked.
 */
export function Door() {
  const fresh = useLibrary((l) => l.state === 'new');
  const docs = useLibrary((l) => [...l.docs.values()].filter((d) => !d.binned && !d.template).length);
  // Nobody has used Zuno in this browser yet, so there is nothing to come back to.
  useEffect(() => {
    if (fresh) location.replace('../sign-up/');
  }, [fresh]);
  if (fresh) return null;
  return (
    <main className="lost door">
      <title>Sign in | Zuno Docs</title>
      <Scene hue="lime">
        <path className="w-tab" d="M92 252V84a62 62 0 0 1 124 0v168z" />
        <path className="w-door" d="M104 252V86a50 50 0 0 1 100 0v166z" />
        <circle className="w-ink" cx="188" cy="166" r="6" />
        <rect className="w-ink" x="64" y="252" width="180" height="6" rx="3" />
      </Scene>
      <h1 className="h">Sign in to open Zuno</h1>
      <p>{docs ? `${count(docs, 'document')} ${docs === 1 ? 'is' : 'are'} waiting for you in this browser.` : 'Your workspace is waiting for you in this browser.'}</p>
      <div className="row">
        <a className="btn primary" href="../sign-in/">
          <Icon name="log-in" />
          Sign in
        </a>
        <a className="btn outline" href="../sign-up/">
          Make an account
        </a>
        {docs > 0 && (
          <button type="button" className="btn outline" onClick={() => void downloadAll()}>
            <Icon name="download" />
            Download my documents
          </button>
        )}
      </div>
      <Toaster />
    </main>
  );
}
