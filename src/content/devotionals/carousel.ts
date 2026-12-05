import type { Devotional } from '@/content/devotionals';
import { dayNumberFor, dayToShow, FIRST_DAY } from '@/content/devotionals/today';
import { addDays, isDateKey, type DateKey } from '@/services/streak';

/*
 * Which days Home's verse carousel shows. Pure: the date and the development
 * preview day are passed in.
 *
 *   - Every past day of the current cycle, oldest first, each one open:
 *     from 1 January of the current year (never before 1 January 2027) up
 *     to yesterday. On 1 January from 2028, only yesterday across the year
 *     boundary (Day 365). Before 2 January 2027 there are none.
 *   - Today is always shown.
 *   - Tomorrow, locked, only if it is a different devotional from today's.
 *     Before launch "tomorrow" would be Day 1 again, and around 29 February
 *     (which repeats Day 59) a neighbour can be the same day: those are hidden.
 *   - No day ever appears twice, and no past day repeats today's: 29
 *     February repeats Day 59, so it shows once, with the later date.
 *   - A preview day (TEMP DEV) moves everything with it, as if it were that
 *     date in 2027: Days 1 to the day before as past days, and a locked tomorrow.
 */

/**
 * A past day: a real devotional day that can be opened. `dateKey` is the
 * date it was (2027 dates for a preview day); `yesterday` is true for the
 * day before today.
 */
export type PastDay = { kind: 'past'; day: number; dateKey: DateKey; yesterday: boolean };
export type TodayDay = { kind: 'today'; day: number };
/**
 * Tomorrow carries no day and no content, so nothing about it can ever be
 * shown before midnight: its card is built from this alone.
 */
export type LockedDay = { kind: 'tomorrow' };

export type CarouselDays = {
  /** Oldest first. */
  past: PastDay[];
  today: TodayDay;
  tomorrow: LockedDay | null;
};

/** The 2027 date of a devotional day, for a preview day. */
const dateIn2027 = (day: number): DateKey => addDays(FIRST_DAY, day - 1);

function realPastDays(dateKey: DateKey, today: number): PastDay[] {
  if (dateKey <= FIRST_DAY) return [];
  const yesterdayKey = addDays(dateKey, -1);
  const yearStart: DateKey = `${dateKey.slice(0, 4)}-01-01`;
  // On 1 January only yesterday, across the year boundary.
  let key = dateKey === yearStart ? yesterdayKey : yearStart;
  if (key < FIRST_DAY) key = FIRST_DAY;

  const past: PastDay[] = [];
  for (; key <= yesterdayKey; key = addDays(key, 1)) {
    const day = dayNumberFor(key);
    if (day === today) continue;
    const entry: PastDay = { kind: 'past', day, dateKey: key, yesterday: key === yesterdayKey };
    // 29 February repeats Day 59: keep one card, with the later date.
    if (past.length > 0 && past[past.length - 1].day === day) past[past.length - 1] = entry;
    else past.push(entry);
  }
  return past;
}

export function carouselDays(dateKey: DateKey, previewDay: number | null): CarouselDays {
  const today = dayToShow(previewDay, dateKey);

  if (previewDay !== null) {
    const past: PastDay[] = [];
    for (let day = 1; day < today; day++) {
      past.push({ kind: 'past', day, dateKey: dateIn2027(day), yesterday: day === today - 1 });
    }
    return { past, today: { kind: 'today', day: today }, tomorrow: { kind: 'tomorrow' } };
  }

  if (!isDateKey(dateKey)) {
    return { past: [], today: { kind: 'today', day: today }, tomorrow: null };
  }

  const tomorrow = dayNumberFor(addDays(dateKey, 1));
  return {
    past: realPastDays(dateKey, today),
    today: { kind: 'today', day: today },
    tomorrow: tomorrow !== today ? { kind: 'tomorrow' } : null,
  };
}

export type CarouselCard = PastDay | TodayDay | LockedDay;

/** The cards in order, left to right: the past days, today, then tomorrow. */
export function carouselOrder(days: CarouselDays): CarouselCard[] {
  return days.tomorrow ? [...days.past, days.today, days.tomorrow] : [...days.past, days.today];
}

/** The day numbers Read may open besides today (see readDay). */
export const pastDayNumbers = (days: CarouselDays): number[] => days.past.map((d) => d.day);

/** The Earlier days screen's list: every past day, newest first. */
export const earlierDays = (days: CarouselDays): PastDay[] => [...days.past].reverse();

// Screen reader text for the cards.

export function todayCardLabel(devotional: Devotional): string {
  return `Today's verse, Day ${devotional.day}. ${devotional.title}. ${devotional.verse.text} ${devotional.verse.reference}.`;
}
export const TODAY_CARD_HINT = "Opens today's reading.";

/** A past day's card: "Yesterday's verse" for yesterday, "Earlier verse" before that. */
export function pastCardLabel(devotional: Devotional, yesterday: boolean): string {
  const which = yesterday ? "Yesterday's verse" : 'Earlier verse';
  return `${which}, Day ${devotional.day}. ${devotional.title}. ${devotional.verse.reference}.`;
}
export const PAST_CARD_HINT = "Opens that day's reading.";

/** A row on the Earlier days screen: "Day 12, Title, Tuesday, 12 January 2027". */
export function earlierDayLabel(devotional: Devotional, date: string): string {
  return `Day ${devotional.day}, ${devotional.title}, ${date}`;
}

/** Fixed: the locked card never says anything about tomorrow's content. */
export const LOCKED_DAY_LABEL = "Tomorrow's verse is locked. It unlocks at midnight.";
