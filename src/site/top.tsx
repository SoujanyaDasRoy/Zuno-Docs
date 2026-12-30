import { hydrateRoot } from 'react-dom/client';
import { Top } from './frame.tsx';

// The privacy policy and the terms are plain text. Only the bar above them does something.
hydrateRoot(document.getElementById('root')!, <Top up="../" />);
