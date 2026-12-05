/*
 * The day Read shows. Read opens today's devotional, or a past day of the
 * current cycle given as `?day=N` (Home's past cards and Earlier days); the
 * allowed past days come from carouselDays (pastDayNumbers). Pure, so the
 * rule can be tested.
 *
 * N must be a whole number written plainly (no leading zero, no sign).
 * Anything else, and any day that is neither today nor a past day of the
 * cycle, including tomorrow from a link, shows today: tomorrow stays locked
 * until midnight.
 */
export function readDay(param: unknown, today: number, pastDays: readonly number[]): number {
  if (typeof param !== 'string' || !/^[1-9]\d{0,2}$/.test(param)) return today;
  const day = Number(param);
  return day === today || pastDays.includes(day) ? day : today;
}
