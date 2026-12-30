import { startTransition, useEffect, useState } from 'react';
import { pages, type PageId } from '../settings/pages.ts';

export type Route =
  | { name: 'recents' | 'inbox' | 'starred' | 'bin' | 'folders' | 'assets' | 'templates' }
  | { name: 'folder' | 'tag'; id: string }
  | { name: 'doc' | 'versions' | 'compare' | 'asset'; id: string }
  | { name: 'settings'; page?: PageId }
  | { name: 'sidebar' }
  | { name: 'lost' };

const alone = ['inbox', 'starred', 'bin', 'folders', 'assets', 'templates', 'sidebar'] as const;
const things = ['doc', 'versions', 'compare', 'asset', 'folder', 'tag'] as const;

/** What an address means. One that means nothing is "lost", which gets a page that says so. */
export function routeAt(address: string): Route {
  const [first, id, ...rest] = address.replace(/^#\/?/, '').split('/');
  const place = alone.find((name) => name === first);
  const thing = things.find((name) => name === first);
  const page = pages.find((p) => p.id === id)?.id;
  if (rest.length) return { name: 'lost' };
  if (!first && !id) return { name: 'recents' };
  if (place && !id) return { name: place };
  if (thing && id) return { name: thing, id };
  if (first === 'settings' && (page || !id)) return { name: 'settings', page };
  return { name: 'lost' };
}

/**
 * Where you are, from the address. It changes as a transition, so the old screen stays until the new one is ready.
 * Each page also remembers how many pages of Zuno lie behind it, so "back" never leads out of Zuno.
 */
export function useRoute() {
  const [route, setRoute] = useState(() => routeAt(location.hash));
  useEffect(() => {
    let behind: number = history.state?.behind ?? 0;
    history.replaceState({ behind }, '');
    const change = () => {
      behind = history.state?.behind ?? behind + 1;
      history.replaceState({ behind }, '');
      startTransition(() => setRoute(routeAt(location.hash)));
    };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  return route;
}

export const go = (address: string) => {
  location.hash = address;
};
/** The same, but going back afterwards skips the page you are on. */
export const goInstead = (address: string) => {
  history.replaceState(history.state, '', address);
  dispatchEvent(new HashChangeEvent('hashchange'));
};
/** To the page you came from, or somewhere sensible if this is the first one. */
export const back = (first: string) => (history.state?.behind ? history.back() : go(first));

/** Leaves a page before removing what it shows, so nobody sees "nothing here" flash by on the way out. */
export function leave(page: string, next: string, remove: () => void) {
  if (location.hash !== page) return remove();
  addEventListener('hashchange', () => setTimeout(remove, 100), { once: true });
  go(next);
}
