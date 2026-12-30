// Every page runs this before anything is drawn, so a dark screen never flashes white and words don't jump to another size.
// src/ui/look.ts reads the same choices the same way. Change both together.
{
  const page = document.documentElement;
  const kept = (name) => {
    try {
      return localStorage.getItem('zuno.' + name);
    } catch {
      return null;
    }
  };
  const wants = (what) => matchMedia('(' + what + ')').matches;
  // Light until you choose something else
  const theme = kept('theme') ?? 'light';

  page.classList.toggle('dark', theme === 'dark' || (theme !== 'light' && wants('prefers-color-scheme: dark')));
  page.classList.toggle('strong', (kept('strong') ?? String(wants('prefers-contrast: more'))) === 'true');
  page.dataset.size = kept('size') ?? 1;
}
