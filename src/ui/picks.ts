import { shared } from './shared.ts';

/** While someone picks files from Assets: what to do with the ids of the ones they choose. App.tsx shows the window for it. */
export const picking = shared<((ids: string[]) => void) | null>(null);
