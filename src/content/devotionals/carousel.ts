import type { Devotional } from '@/content/devotionals';
import { dayNumberFor, dayToShow, FIRST_DAY } from '@/content/devotionals/today';
import { addDays, isDateKey, type DateKey } from '@/services/streak';

/*
 * Which days Home's verse carousel shows. Pure: the date and the development
 * preview day are passed in.
 *
 *   - Today is always shown.
 *   - Yesterday only from 2 January 2027 (yesterday must be on or after
 *     1 January 2027), and only if it is a different devotional from today's.
 *   - Tomorrow, locked, only if it is a different devotional from today's.
 *     Before launch "tomorrow" would be Day 1 again, and around 29 February
 *     (which repeats Day 59) a neighbour can be the same day: those are hidden.
 *   - A preview day (TEMP DEV) moves the neighbours with it, as if it were that
 *     date in 2027: no yesterday on Day 1, and a locked tomorrow on Day 365.
 */

/** Yesterday: a real devotional day that can be opened. */
export type YesterdayDay = { kind: 'yesterday'; day: number };
export type TodayDay = { kind: 'today'; day: number };
/**
 * Tomorrow carries no day and no content, so nothing about it can ever be
 * shown before midnight: its card is built from this alone.
 */
export type LockedDay = { kind: 'tomorrow' };

export type CarouselDays = {
  yesterday: YesterdayDay | null;
  today: TodayDay;
  tomorrow: LockedDay | null;
};

export function carouselDays(dateKey: DateKey, previewDay: number | null): CarouselDays {
  const today = dayToShow(previewDay, dateKey);

  if (previewDay !== null) {
    return {
      yesterday: today > 1 ? { kind: 'yesterday', day: today - 1 } : null,
      today: { kind: 'today', day: today },
      tomorrow: { kind: 'tomorrow' },
    };
  }

  if (!isDateKey(dateKey)) {
    return { yesterday: null, today: { kind: 'today', day: today }, tomorrow: null };
  }

  const yesterdayKey = addDays(dateKey, -1);
  const yesterday = dayNumberFor(yesterdayKey);
  const tomorrow = dayNumberFor(addDays(dateKey, 1));

  return {
    yesterday:
      yesterdayKey >= FIRST_DAY && yesterday !== today ? { kind: 'yesterday', day: yesterday } : null,
    today: { kind: 'today', day: today },
    tomorrow: tomorrow !== today ? { kind: 'tomorrow' } : null,
  };
}

/** The cards in order, left to right. */
export function carouselOrder(days: CarouselDays): (YesterdayDay | TodayDay | LockedDay)[] {
  return [days.yesterday, days.today, days.tomorrow].filter(
    (d): d is YesterdayDay | TodayDay | LockedDay => d !== null
  );
}

// Screen reader text for the cards.

export function todayCardLabel(devotional: Devotional): string {
  return `Today's verse, Day ${devotional.day}. ${devotional.title}. ${devotional.verse.text} ${devotional.verse.reference}.`;
}
export const TODAY_CARD_HINT = "Opens today's reading.";

export function yesterdayCardLabel(devotional: Devotional): string {
  return `Yesterday's verse, Day ${devotional.day}. ${devotional.title}. ${devotional.verse.reference}.`;
}
export const YESTERDAY_CARD_HINT = "Opens yesterday's reading.";

/** Fixed: the locked card never says anything about tomorrow's content. */
export const LOCKED_DAY_LABEL = "Tomorrow's verse is locked. It unlocks at midnight.";
