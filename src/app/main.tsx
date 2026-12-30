import '@fontsource-variable/funnel-display';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/noto-nastaliq-urdu';
import '../ui/ui.css';
import './app.css';
import { preloadFeatures } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { checkAccount, openLibrary } from '../library/library.ts';
import { App } from './App.tsx';

// Motion fetches its layout and drag code when first needed. Zuno needs it on the first click, so fetch it now.
void preloadFeatures();
void openLibrary();
void checkAccount();
// You may have signed out on another device, or your sign-in ran out, while this tab stayed open.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void checkAccount();
});
addEventListener('online', () => void checkAccount());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Keeps Zuno's own files in the browser, so it opens without internet. Browsers allow this on https and localhost only.
if (import.meta.env.PROD) {
  addEventListener('load', () => {
    navigator.serviceWorker?.register('../offline.js', { updateViaCache: 'none' }).catch((error) => console.warn('Zuno won’t open without internet.', error));
  });
} else {
  // A build tried out on this same address would otherwise stay in the way.
  void navigator.serviceWorker?.getRegistrations().then((all) => all.forEach((one) => one.unregister()));
}
