import { br, bullets, doc, h, lead, mark, p, quote, steps, table, todo } from './build.ts';
import { dayOf } from './facts.ts';
import { pathOf } from './places.ts';
import type { Doc, Fact, Folder, Piece, Tag } from './types.ts';
import type { Version } from './versions.ts';
import { DAY } from './when.ts';

/** A made-up library's workspace, so a new Zuno isn't empty. Delete this file and its uses in library.ts and activity.ts to start with nothing. */

const folders: Omit<Folder, 'made'>[] = [
  { id: 'plans', name: 'Plans', hue: 'blue', parent: null },
  { id: 'trial', name: 'Opening trial', hue: 'blue', parent: 'plans' },
  { id: 'letters', name: 'Letters', hue: 'orange', parent: null },
  { id: 'meetings', name: 'Meeting notes', hue: 'violet', parent: null },
  { id: 'volunteers', name: 'Volunteers', hue: 'pink', parent: null },
  { id: 'events', name: 'Events', hue: 'yellow', parent: null },
  { id: 'notices', name: 'Notices', hue: 'green', parent: null },
];

const tags: Omit<Tag, 'made'>[] = [
  { id: 'funding', name: 'funding', hue: 'green' },
  { id: 'board', name: 'for the board', hue: 'violet' },
  { id: 'draft', name: 'draft', hue: 'yellow' },
];

const link = (id: string): Piece => ({ type: 'docLink', attrs: { id } });

const night = doc(
  lead(
    'The library closes at six, just when most people finish work. This proposal keeps one room open until midnight, ',
    mark('comment', 'three nights a week', { id: 'nights' }),
    ', starting with a six-week trial.',
  ),
  h('What people asked for'),
  p(
    'We read a year of notes from the suggestion box. The same three requests kept coming up: somewhere quiet, somewhere warm, and somewhere that ',
    mark('comment', 'doesn’t expect you to buy a coffee', { id: 'coffee' }),
    '.',
  ),
  quote(p('رات کو پڑھنے کے لیے کوئی خاموش جگہ نہیں ملتی۔'), p('“There’s nowhere quiet to read at night.” A note from the suggestion box.')),
  {
    type: 'figure',
    attrs: {
      src: './sample/reading-room.svg',
      alt: 'Floor plan. The reading room is lit, with six tables. The side entrance is on the right.',
    },
    content: [{ type: 'text', text: 'The reading room after six. ' }, mark('comment', 'Everything else stays locked.', { id: 'locked' })],
  },
  h('Opening nights'),
  table(
    ['Night', 'Hours', 'At the desk'],
    ['Tuesday', '6 pm to midnight', 'Meera'],
    ['Thursday', '6 pm to midnight', 'Tomas'],
    ['Saturday', '6 pm to midnight', 'Needs volunteers'],
  ),
  h('Before the trial starts'),
  todo(
    ['x Ask the caretaker about heating after nine'],
    ['Check that a wheelchair fits through ', mark('comment', 'the side entrance', { id: 'step' })],
    ['Find two volunteers for Saturdays'],
  ),
  h('What it costs'),
  p('Heating and light for one room, and a guard for the last two hours. The full figures are in ', link('budget'), '.'),
);

type Draft = Pick<Doc, 'id' | 'title' | 'folder' | 'body' | 'by'> & Partial<Doc> & { days: number };

/** `days` is how long ago each one was edited, so the workspace always looks recently used. */
export function sample(now = Date.now()): { folders: Folder[]; tags: Tag[]; docs: Doc[] } {
  const back = (days: number) => now - days * DAY;
  const status = (value: string): Fact => ({ name: 'Status', kind: 'choice', value, choices: ['Waiting', 'Sent', 'Done'] });
  const due = (days: number): Fact => ({ name: 'Due date', kind: 'day', value: dayOf(now + days * DAY) });
  const drafts: Draft[] = [
    {
      id: 'night',
      title: 'Night reading room',
      folder: 'plans',
      tags: ['funding', 'board'],
      star: true,
      by: 'meera',
      days: 0.09,
      created: back(22),
      opened: back(1),
      about: 'One room stays open until midnight, as a trial of six weeks.',
      facts: [due(19), status('Waiting'), { name: 'Budget', kind: 'number', value: '£1,071' }, { name: 'Board said yes', kind: 'yes', value: 'yes' }],
      body: night,
      comments: [
        {
          id: 'coffee',
          by: 'meera',
          at: back(0.2),
          text: 'Please keep this line. It’s why half of them wrote in.',
          replies: [{ by: 'asha', at: back(0.18), text: 'Kept. It’s my favourite one.' }],
        },
        { id: 'step', by: 'guest', at: back(0.14), text: 'There’s a step here. A small ramp would fix it.', replies: [] },
        {
          id: 'nights',
          by: 'tomas',
          at: back(2.3),
          text: 'Two would be easier to staff.',
          replies: [{ by: 'asha', at: back(2.1), text: 'People asked for three.' }],
          resolved: 'tomas',
        },
        { id: 'locked', by: 'meera', at: back(1.2), text: 'Say that the front doors are locked too.', replies: [], resolved: 'asha' },
      ],
    },
    {
      id: 'budget',
      title: 'Room budget',
      folder: null,
      parent: 'night',
      tags: ['funding'],
      by: 'asha',
      days: 0.17,
      body: doc(
        table(
          ['Each night', 'Cost'],
          ['Heating', '£18.40'],
          ['Light', '£3.15'],
          ['Guard, two hours', '£31.70'],
          ['Tea and cups', '£6.25'],
          ['Total', '£59.50'],
        ),
        p('Three nights a week for six weeks comes to £1,071. The heating figure is from last winter, so it could move a little.'),
      ),
    },
    {
      id: 'letter',
      title: 'Letter to the council',
      folder: 'letters',
      tags: ['funding'],
      by: 'tomas',
      days: 1,
      facts: [due(16), status('Waiting')],
      body: doc(
        p('Riverside Library', br, '12 December'),
        p('To the members of the council,'),
        p(
          'Our library closes at six. For most people in this town, that is before the working day has ended. We would like to keep one room open later, three nights a week, and see who comes.',
        ),
        p(
          'We are asking for six weeks, not a permanent change. At the end we will share what we counted, what it cost and what people told us.',
        ),
        p('Every detail is in ', link('night'), ', and we would be glad to show you.'),
        p('Yours sincerely,', br, 'Asha Rao'),
      ),
    },
    {
      id: 'handbook',
      title: 'Volunteer handbook',
      folder: 'volunteers',
      tags: ['draft'],
      star: true,
      by: 'asha',
      days: 9,
      opened: back(1.1),
      body: doc(
        lead('Everything you need for a shift, from the first key to the last light.'),
        h('Opening up'),
        steps('Side door first, then the hall lights.', 'Put the kettle on.', 'Check the returns box.'),
        h('Locking up'),
        steps('Walk the room once, slowly.', 'Turn the heating down before you lock up.', 'Leave the key with the caretaker.'),
      ),
    },
    {
      id: 'meeting',
      title: 'Board meeting, December',
      folder: 'meetings',
      tags: ['board'],
      by: 'tomas',
      days: 4,
      body: doc(
        h('Who came'),
        p('Meera, Tomas, Asha and four members'),
        h('What we decided'),
        p('We went through ', link('night'), ' first, page by page.'),
        bullets('Try the late room for six weeks.', 'Ask for a second quote on the heating.', 'Meet again on 14 January.'),
      ),
    },
    {
      id: 'story',
      title: 'کہانی کا وقت',
      folder: 'events',
      tags: ['draft'],
      by: 'meera',
      days: 4.2,
      body: doc(
        lead('بچوں کے لیے اردو کہانیاں'),
        p('ہر اتوار، شام چار بجے۔ داخلہ مفت ہے۔'),
        p('Story time in Urdu, every Sunday at four. Free, and grown-ups are welcome too.'),
      ),
    },
    {
      id: 'quiet',
      title: 'Quiet after eight',
      folder: 'notices',
      tags: ['draft'],
      by: 'asha',
      days: 20,
      opened: back(8),
      body: doc(lead('Whisper if you must.', br, 'Turn pages gently.')),
    },
    {
      id: 'list',
      title: 'Winter reading list',
      folder: 'notices',
      tags: ['draft'],
      by: 'asha',
      days: 8,
      facts: [status('Done')],
      body: doc(
        lead('Twelve books for long evenings, picked by the people at the desk.'),
        h('Short ones first'),
        bullets('Meera’s three', 'Tomas’s two', 'One we argued about'),
        h('For a whole weekend'),
        bullets('The big blue one', 'Anything from the bottom shelf'),
      ),
    },
    {
      id: 'lamps',
      title: 'Thank you for the lamps',
      folder: 'letters',
      tags: ['funding'],
      by: 'asha',
      days: 34,
      body: doc(
        p('Riverside Library', br, '21 November'),
        p('Dear neighbours,'),
        p('Thank you for the six lamps. They are on the long tables now, and the room has never looked warmer.'),
        p('With love from all of us at the desk'),
      ),
    },
    {
      id: 'keys',
      title: 'Key holders',
      folder: 'volunteers',
      tags: ['draft'],
      by: 'tomas',
      days: 36,
      body: doc(lead('Who to ring when the door won’t open.'), p('Side door: Asha', br, 'Front doors: Tomas')),
    },
    {
      id: 'rota',
      title: 'First week rota',
      folder: 'trial',
      tags: ['draft'],
      by: 'meera',
      days: 38,
      body: doc(table(['Night', 'Who'], ['Tuesday', 'Meera and Asha'], ['Thursday', 'Tomas and Meera'], ['Saturday', 'Asha and Tomas'])),
    },
    {
      id: 'poetry',
      title: 'Poetry by lamplight',
      folder: 'events',
      tags: ['draft'],
      by: 'asha',
      days: 45,
      opened: back(40),
      body: doc(lead('Bring one poem and a warm coat.')),
    },
    {
      id: 'evening',
      title: 'Name of the evening',
      template: { name: 'Evening notice', into: 'events' },
      folder: null,
      by: 'asha',
      days: 52,
      body: doc(lead('Day and time'), p('Who it is for, and what to bring.'), p('It’s free, and everyone is welcome.')),
    },
    {
      id: 'shift',
      title: 'Shift, day',
      template: { name: 'Shift note', into: 'volunteers' },
      folder: null,
      by: 'tomas',
      days: 51,
      body: doc(h('Who was here'), p('Names'), h('Before you lock up'), todo(['Heating down'], ['Lights off'], ['Key back with the caretaker'])),
    },
    {
      id: 'grant',
      title: 'Grant report',
      template: { name: 'Grant report', into: 'plans' },
      folder: null,
      by: 'meera',
      days: 50,
      body: doc(
        lead('What the money was for.'),
        table(['Item', 'Cost'], ['Heating', '£'], ['Light', '£']),
        h('What changed'),
        p('Who came, and what they said about it.'),
      ),
    },
  ];
  const docs = drafts.map(({ days, ...draft }): Doc => ({
    tags: [],
    star: false,
    comments: [],
    view: 'canvas',
    created: back(days + 3),
    author: draft.by,
    opened: 0,
    edited: back(days),
    rev: 1,
    ...draft,
  }));
  return { folders: folders.map((f, made) => ({ ...f, made })), tags: tags.map((t, made) => ({ ...t, made })), docs };
}

/** How the proposal in Plans grew, the oldest version first. The version history shows it. */
export function sampleVersions(now = Date.now()): Version[] {
  const [, , , quoted, , nights, , before, , costs] = night.content!;
  const start = (till: string, often: string) =>
    lead(`The library closes at six, just when most people finish work. This proposal keeps one room open until ${till}, ${often} nights a week.`);
  const asked = (often: string, what: string) => [
    h('What people asked for'),
    p(`We read a year of notes from the suggestion box. The same ${often} requests kept coming up: ${what}.`),
  ];
  const cost = (last: string) => [costs, p(`Heating and light for one room, and a guard for the last ${last}. The full figures are in `, link('budget'), '.')];
  const plan = [
    nights,
    table(['Night', 'Hours', 'At the desk'], ['Tuesday', '6 pm to eleven', 'Meera'], ['Thursday', '6 pm to eleven', 'Tomas']),
    before,
    todo(['Ask the caretaker about heating after nine'], ['Find two volunteers for Saturdays']),
  ];
  const two = asked('two', 'somewhere quiet and somewhere warm');
  const grown: [days: number, by: string, body: Piece, more?: Partial<Version>][] = [
    [22, 'meera', doc(start('ten', 'five'), p('First ask who has the keys, and what the heating costs.')), { title: 'Reading at night' }],
    [8.7, 'asha', doc(start('ten', 'two'), ...cost('hour'))],
    [3.8, 'meera', doc(start('ten', 'two'), ...two, quoted, ...cost('hour'))],
    [1.27, 'tomas', doc(start('eleven', 'two'), ...two, quoted, ...plan, ...cost('hour'))],
    [0.94, 'asha', doc(start('eleven', 'two'), ...two, quoted, ...plan, ...cost('two hours')), { name: 'Sent to the council' }],
    [0.15, 'meera', doc(start('midnight', 'three'), ...asked('three', 'somewhere quiet, somewhere warm, and somewhere free'), quoted, ...plan, ...cost('two hours'))],
  ];
  return grown.map(([days, by, body, more]) => {
    const at = now - days * DAY;
    return { id: `night/${at}`, doc: 'night', at, by, title: 'Night reading room', body, ...more };
  });
}

/**
 * The examples nobody has written in yet. Writing and commenting set a new `edited` time. Opening, moving and tagging don't.
 * One with a page of yours inside stays too, because pages go to the Recycle Bin with the document they are in.
 */
export function untouched(docs: Iterable<Doc>): Doc[] {
  const now = Date.now();
  const examples = new Map(sample(now).docs.map((d) => [d.id, d]));
  const age = (doc: Doc) => doc.edited - doc.created;
  const notes = ({ about, facts }: Doc) => JSON.stringify([about, facts]);
  const asMade = (d: Doc) => {
    const example = examples.get(d.id);
    if (d.binned || !example || Math.abs(age(d) - age(example)) >= 1) return false;
    if (!d.about && !d.facts?.length) return true;
    // The due dates are counted from the day the examples were made.
    return notes(d) === notes(sample(now + d.edited - example.edited).docs.find((x) => x.id === d.id)!);
  };
  const all = new Map([...docs].map((d) => [d.id, d]));
  const holding = new Set([...all.values()].filter((d) => !d.binned && !asMade(d)).flatMap((d) => pathOf(d, all)));
  return [...all.values()].filter((d) => asMade(d) && !holding.has(d));
}
