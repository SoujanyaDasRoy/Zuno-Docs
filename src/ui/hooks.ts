import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { sayWhy } from './late.ts';
import { working } from './Toast.tsx';

const paper = matchMedia('print');
/** Follows a CSS media query. */
export function useMedia(query: string) {
  const media = useMemo(() => matchMedia(query), [query]);
  const watch = useCallback(
    (f: () => void) => (media.addEventListener('change', f), () => media.removeEventListener('change', f)),
    [media],
  );
  // Paper is as narrow as a phone, but printing is no reason to change to the phone's layout.
  const last = useRef(media.matches);
  return useSyncExternalStore(watch, () => (paper.matches ? last.current : (last.current = media.matches)));
}

/** A part of the app that loads when someone first needs it. `fail` puts things back if it doesn't come. */
export function useLate<T>(needed: boolean, load: () => Promise<{ default: T }>, fail: () => void) {
  const [part, setPart] = useState<{ it: T }>();
  useEffect(() => {
    if (!needed || part) return;
    const done = working('One moment…');
    load().then(
      (loaded) => {
        done();
        setPart({ it: loaded.default });
      },
      () => {
        done();
        fail();
        void sayWhy();
      },
    );
  }, [needed]);
  return part?.it;
}

/** True on screens narrow enough for the phone layout. */
export const usePhone = () => useMedia('(max-width: 760px)');

/** How much of the bottom of the page lies under a phone's keyboard. Some phones make the page smaller instead. */
export const covered = () => {
  const view = window.visualViewport;
  return view ? Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) : 0;
};
/** How far something at the bottom of the screen must move up to stay above a phone's keyboard. */
export function useLift() {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const look = () => setLift(covered());
    look();
    view.addEventListener('resize', look);
    view.addEventListener('scroll', look);
    return () => {
      view.removeEventListener('resize', look);
      view.removeEventListener('scroll', look);
    };
  }, []);
  return lift;
}

const scrolls = new Map<string, number>();
/** For the part of a page that scrolls. When you come back to the page, it is where you left it. */
export function useScroll(page: string) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = scrolls.get(page) ?? 0;
    return () => void scrolls.set(page, el.scrollTop);
  }, [page]);
  return ref;
}

/** State that is still there next time, for choices such as grid or list. Not for documents. */
export function useStored<T>(key: string, first: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(`zuno.${key}`)!) ?? first;
    } catch {
      return first;
    }
  });
  const store = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(`zuno.${key}`, JSON.stringify(next));
      } catch {
        // Storage is full or blocked. The choice still works until the page closes.
      }
    },
    [key],
  );
  return [value, store] as const;
}
