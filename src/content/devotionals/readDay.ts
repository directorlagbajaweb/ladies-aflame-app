/*
 * The day Read shows. Read opens today's devotional, or an earlier day given
 * as `?day=N` (Home's yesterday card). Pure, so the rule can be tested.
 *
 * N must be a whole number from 1 to today's day. Yesterday's day is also
 * allowed, because on 1 January after the first year yesterday is Day 365.
 * Anything else, including tomorrow from a link, shows today: tomorrow stays
 * locked until midnight.
 */
export function readDay(param: unknown, today: number, yesterday: number | null): number {
  if (typeof param !== 'string' || !/^[1-9]\d{0,2}$/.test(param)) return today;
  const day = Number(param);
  if (day <= today || day === yesterday) return day;
  return today;
}
