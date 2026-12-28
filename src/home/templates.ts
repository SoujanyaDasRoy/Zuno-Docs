import { bullets, br, doc, h, lead, p, table, todo } from '../library/build.ts';
import type { Hue, Piece } from '../library/types.ts';
import type { IconName } from '../ui/Icon.tsx';

/** Ready-made starts. The text says what to write, so it can be typed over. */
export const templates: { name: string; about: string; hue: Hue; icon: IconName; tab?: string; make: () => { title: string; body: Piece } }[] = [
  {
    name: 'Letter',
    about: 'Address, greeting, sign-off',
    hue: 'orange',
    icon: 'mail',
    make: () => ({
      title: 'Letter',
      body: doc(
        p('Your name', br, 'Your address'),
        p('To whom it may concern,'),
        p('Say what you are writing about in the first sentence.'),
        p('Then the details, one thing to a paragraph.'),
        p('Yours sincerely,', br, 'Your name'),
      ),
    }),
  },
  {
    name: 'Meeting minutes',
    about: 'Who came, what was decided',
    hue: 'violet',
    icon: 'users',
    tab: 'Minutes',
    make: () => ({
      title: `Meeting, ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format()}`,
      body: doc(
        h('Who came'),
        p('Names'),
        h('What we decided'),
        bullets('The first decision'),
        h('To do'),
        todo(['Who does what, and by when']),
      ),
    }),
  },
  {
    name: 'Plan',
    about: 'The idea, steps, costs',
    hue: 'green',
    icon: 'map-pin',
    make: () => ({
      title: 'Plan',
      body: doc(
        lead('The idea in two sentences: what changes, and for whom.'),
        h('Why now'),
        p('What happens if nobody does this?'),
        h('Steps'),
        todo(['The first step']),
        h('What it costs'),
        table(['Item', 'Cost'], ['', ''], ['Total', '']),
      ),
    }),
  },
];
