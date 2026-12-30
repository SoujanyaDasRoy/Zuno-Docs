import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { Foot, Top } from './frame.tsx';
import { Landing } from './Landing.tsx';

/** What vite.config.ts writes into the pages: `<!--write:landing-->` becomes the home page. home.tsx and top.tsx bring it to life in the browser. */
export const write: Record<string, () => string> = {
  landing: () => renderToString(<Landing />),
  top: () => renderToString(<Top up="../" />),
  foot: () => renderToStaticMarkup(<Foot up="../" />),
};
