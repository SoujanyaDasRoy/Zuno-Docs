import '@fontsource-variable/funnel-display';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/noto-nastaliq-urdu';
import '../ui/ui.css';
import './app.css';
import { preloadFeatures } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { openLibrary } from '../library/library.ts';
import { App } from './App.tsx';

// Motion fetches its layout and drag code when first needed. Zuno needs it on the first click, so fetch it now.
void preloadFeatures();
void openLibrary();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
