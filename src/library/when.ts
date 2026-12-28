import { count } from './text.ts';

const words = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;

const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);

/** "just now", "3 hours ago", "yesterday", "last week", "on 21 November" */
export function ago(then: number, now = Date.now()) {
  const minutes = (now - then) / MINUTE;
  // Rounded, because a day is 23 or 25 hours long when the clocks change.
  const days = Math.round((midnight(now) - midnight(then)) / DAY);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return words.format(-Math.floor(minutes), 'minute');
  if (days < 1) return words.format(-Math.floor(minutes / 60), 'hour');
  if (days < 7) return words.format(-days, 'day');
  if (days < 30) return words.format(-Math.floor(days / 7), 'week');
  return `on ${date(then, now)}`;
}

/** "today", "yesterday" or "23 December" */
export function day(then: number, now = Date.now()) {
  const days = Math.round((midnight(now) - midnight(then)) / DAY);
  return days === 0 || days === 1 ? words.format(-days, 'day') : date(then, now);
}
/** "9:05" or "17:30" */
export const time = (then: number) => `${new Date(then).getHours()}:${String(new Date(then).getMinutes()).padStart(2, '0')}`;

/** How long a deleted document waits in the Recycle Bin. */
export const KEPT_DAYS = 30;
export const daysLeft = (binned: number, now = Date.now()) => Math.max(1, Math.ceil(KEPT_DAYS - (now - binned) / DAY));
/** "In the bin for 28 more days" */
export const stays = (binned: number, now = Date.now()) => `In the bin for ${count(daysLeft(binned, now), 'more day')}`;

/** "3 December", with the year when it isn't this one */
export function date(then: number, now = Date.now()) {
  const sameYear = new Date(then).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: sameYear ? undefined : 'numeric' }).format(then);
}
