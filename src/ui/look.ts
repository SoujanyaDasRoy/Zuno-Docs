import { flushSync } from 'react-dom';
import { shared } from './shared.ts';

/** How Zuno looks on this device: the theme, the size of its words, and how strong its lines are. */

export type Mode = 'light' | 'dark' | 'auto';
/** The five text sizes, by name. ui.css says how large each one is. */
export const sizes = ['Small', 'Normal', 'Large', 'Larger', 'Largest'];

const page = document.documentElement;
const device = matchMedia('(prefers-color-scheme: dark)');
const stored = (name: string) => {
  try {
    return localStorage.getItem(`zuno.${name}`);
  } catch {
    return null;
  }
};
const store = (name: string, value: string) => {
  try {
    localStorage.setItem(`zuno.${name}`, value);
  } catch {
    // Storage is blocked. The choice still works for this visit.
  }
};

/** public/early.js reads the same choices, before anything is drawn. Change both together. */
const read = () => ({
  // Light until you choose something else
  mode: (stored('theme') ?? 'light') as Mode,
  size: Number(stored('size') ?? 1),
  strong: (stored('strong') ?? String(matchMedia('(prefers-contrast: more)').matches)) === 'true',
});
type Look = ReturnType<typeof read>;
const isDark = ({ mode }: Look) => (mode === 'auto' ? device.matches : mode === 'dark');

const look = shared({ ...read(), dark: isDark(read()) });
export const useLook = look.use;

function show(next: Look) {
  look.set({ ...next, dark: isDark(next) });
  page.classList.toggle('dark', isDark(next));
  page.classList.toggle('strong', next.strong);
  page.dataset.size = String(next.size);
}
device.addEventListener('change', () => show(look.get()));
// Paper is white, whatever the theme.
addEventListener('beforeprint', () => page.classList.remove('dark'));
addEventListener('afterprint', () => show(look.get()));
addEventListener('storage', (e) => /^zuno\.(theme|size|strong)$/.test(e.key ?? '') && show(read()));

/** Changes the look and remembers it. A new theme opens like an iris from the button you pressed. */
export function changeLook(change: Partial<Look>, from?: Element) {
  const next = { ...look.get(), ...change };
  if (change.mode) store('theme', next.mode);
  if (change.size !== undefined) store('size', String(next.size));
  if (change.strong !== undefined) store('strong', String(next.strong));

  const same = isDark(next) === look.get().dark;
  if (same || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(next);
  const box = from?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : innerWidth / 2;
  const y = box ? box.top + box.height / 2 : 0;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  void document
    .startViewTransition(() => flushSync(() => show(next)))
    .ready.then(() => {
      page.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
      );
    });
}

export const flipTheme = (from?: Element) => changeLook({ mode: look.get().dark ? 'light' : 'dark' }, from);
