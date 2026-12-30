import { hydrateRoot } from 'react-dom/client';
import { Landing } from './Landing.tsx';

hydrateRoot(document.getElementById('root')!, <Landing />);
