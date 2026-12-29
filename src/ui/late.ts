import { toast } from './Toast.tsx';

/** Zuno fetches some of its parts only when someone needs them. This is about the ones that didn't come. */

/** Whether this is why something failed. Chrome, Firefox and Safari each have their own words for it. */
export const didntLoad = (error: unknown) => error instanceof Error && /dynamically imported|module script|preload CSS/i.test(error.message);

/** Why a part didn't come: there is no internet, or a newer Zuno went online and took the old parts away. */
export async function whyNot(): Promise<'offline' | 'old'> {
  const answer = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).catch(() => undefined);
  return answer?.ok ? 'old' : 'offline';
}

export async function sayWhy() {
  if ((await whyNot()) === 'offline') return toast('Zuno has to fetch this part, and there’s no internet right now. What you wrote is safe.');
  toast('A new version of Zuno is out. Load it to use this. What you wrote is safe.', 'Load it', () => location.reload());
}
