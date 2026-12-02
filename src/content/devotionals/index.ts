import data from './devotionals-2027.json';
import type { Devotional, DevotionalYear } from './types';

/*
 * The year of devotionals, bundled with the app. Pure data access only: which
 * day is "today" is worked out elsewhere.
 */

export type { Devotional, DevotionalYear, Passage } from './types';

const YEAR = data as DevotionalYear;

export const DEVOTIONAL_YEAR = YEAR.year;
export const DAYS_IN_YEAR = 365;

/** All days, Day 1 first. */
export const DEVOTIONALS: readonly Devotional[] = YEAR.days;

/** The devotional for day 1 to 365, or null for any other number. */
export function getDevotional(day: number): Devotional | null {
  if (!Number.isInteger(day) || day < 1 || day > DEVOTIONALS.length) return null;
  return DEVOTIONALS[day - 1];
}
