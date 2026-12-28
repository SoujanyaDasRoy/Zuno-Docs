import { useSyncExternalStore } from 'react';

/** One value that any code can set and any component can follow. */
export function shared<T>(first: T) {
  let now = first;
  const watchers = new Set<() => void>();
  const watch = (w: () => void) => (watchers.add(w), () => watchers.delete(w));
  return {
    get: () => now,
    set: (next: T) => {
      now = next;
      watchers.forEach((w) => w());
    },
    use: () => useSyncExternalStore(watch, () => now),
  };
}
