import { hues, type Fact } from './types.ts';
import { date, DAY } from './when.ts';

/** What you note about documents and files yourself, such as "Due date". */

type Noted = { facts?: Fact[] };

/** Days are kept as 2027-01-15. At noon, so no change of the clocks moves one to the day before. */
const noon = (day: string) => new Date(`${day}T12:00`).getTime();
export const dayOf = (time: number) => new Date(time).toLocaleDateString('sv');

/** "15 January", "Yes", "£1,071". Nothing while it is still empty. */
export function sayFact({ kind, value }: Fact, now = Date.now()) {
  if (kind === 'day' && value) return date(noon(value), now);
  if (kind === 'yes' && value) return value === 'yes' ? 'Yes' : 'No';
  return value;
}

const key = (name: string) => name.trim().toLowerCase();
export const factNamed = (name: string, { facts }: Noted) => facts?.find((f) => key(f.name) === key(name));

/** Every fact in use, each name once and still empty. */
export function factsIn(things: Iterable<Noted>): Fact[] {
  const known = new Map<string, Fact>();
  for (const { facts = [] } of things) for (const { name, kind } of facts) if (!known.has(key(name))) known.set(key(name), { name, kind, value: '' });
  return [...known.values()];
}

/** The choices there are for a fact, each with whether something uses it. */
export function choicesFor(name: string, things: Iterable<Noted>): [string, boolean][] {
  const all = [...things].flatMap((t) => factNamed(name, t) ?? []).filter((f) => f.kind === 'choice');
  const used = new Set(all.map((f) => f.value));
  return [...new Set(all.flatMap((f) => [...(f.choices ?? []), f.value]))].filter(Boolean).map((choice) => [choice, used.has(choice)]);
}

/** Its facts without a choice nobody wants any more, or nothing if that isn't on its list. */
export function without(thing: Noted, name: string, choice: string) {
  const fact = factNamed(name, thing);
  if (!fact?.choices?.includes(choice)) return undefined;
  return thing.facts!.map((f) => (f === fact ? { ...f, choices: f.choices!.filter((c) => c !== choice) } : f));
}

/** The colour of a choice, made from its letters, so it is the same everywhere. These numbers make "Waiting" yellow, "Sent" blue and "Done" green. */
export const hueOf = (choice: string) => hues[[...key(choice)].reduce((sum, letter) => (sum * 41 + letter.codePointAt(0)!) % 1787, 7) % 6];

/** Whether a fact is what a filter asks for. A day can be asked for by its month, or by how close it is. */
export function holds({ kind, value }: Fact, wanted: string, now = Date.now()) {
  if (kind !== 'day') return value === wanted;
  const day = (ahead: number) => dayOf(noon(dayOf(now)) + ahead * DAY);
  if (wanted === 'past') return !!value && value < day(0);
  if (wanted === 'week') return value >= day(0) && value < day(7);
  return value.startsWith(wanted);
}

/** What a filter asks for, by the name of the fact, with what `holds` looks for. */
export type Asked = Record<string, string | undefined>;
/** Whether something has every fact a filter asks for. */
export const holdsAll = (thing: Noted, asked: Asked, now?: number) =>
  Object.entries(asked).every(([name, value]) => {
    const fact = factNamed(name, thing);
    return !value || (!!fact && holds(fact, value, now));
  });

/** What a filter can ask about a fact, and how the menu says it. Only what finds something. */
export function waysToAsk(name: string, things: Iterable<Noted>, now = Date.now()): [string, string][] {
  const all = [...things].flatMap((t) => factNamed(name, t) ?? []).filter((f) => f.value);
  const close = [['past', 'Already past'], ['week', 'Next 7 days']].filter(([way]) => all.some((f) => f.kind === 'day' && holds(f, way, now)));
  const month = (day: string) => date(noon(`${day}-01`), now).slice(2);
  const values = all.map((f) => (f.kind === 'day' ? [f.value.slice(0, 7), month(f.value.slice(0, 7))] : [f.value, sayFact(f)]));
  const each = [...new Map(values as [string, string][])].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  return [...(close as [string, string][]), ...each];
}

export type Askable = { name: string; kind: Fact['kind']; ways: [string, string][] };
/** The facts a list can be narrowed down by. One that is asked for stays, even if nothing has it any more. */
export function askable(things: Noted[], asked: Asked = {}): Askable[] {
  const wanted = Object.keys(asked).filter((name) => asked[name]);
  return factsIn([...things, { facts: wanted.map((name) => ({ name, kind: 'words', value: '' })) }])
    .map(({ name, kind }) => ({ name, kind, ways: waysToAsk(name, things) }))
    .filter(({ name, ways }) => ways.length || wanted.includes(name));
}
