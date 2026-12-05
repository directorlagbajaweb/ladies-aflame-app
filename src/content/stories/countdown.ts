// The locked card's wording, in the person's own time zone: how many of their
// calendar days remain until the unlock, and for today, which part of it.

/** Minutes east of UTC at an instant (the phone's zone by default). */
export type UtcOffset = (instant: number) => number;

export const phoneOffset: UtcOffset = (t) => -new Date(t).getTimezoneOffset();

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
/** From this hour (local) an unlock later today is "tonight". */
export const TONIGHT_FROM_HOUR = 17;
/** Before this hour (local) an unlock later today is "this morning". */
export const AFTERNOON_FROM_HOUR = 12;

export const UNLOCKING_LABEL = 'Unlocking…';

function localDay(t: number, offset: UtcOffset): number {
  return Math.floor((t + offset(t) * 60_000) / DAY_MS);
}

function localHour(t: number, offset: UtcOffset): number {
  const ms = (((t + offset(t) * 60_000) % DAY_MS) + DAY_MS) % DAY_MS;
  return Math.floor(ms / HOUR_MS);
}

/**
 * "Unlocks in 3 days", "Unlocks tomorrow", "Unlocks tonight", "Unlocks this
 * morning" / "this afternoon", "Unlocks soon" (under an hour), or
 * "Unlocking…" once the time has passed and the list hasn't caught up yet.
 */
export function countdownLabel(now: number, releaseAt: number, offset: UtcOffset = phoneOffset): string {
  const left = releaseAt - now;
  if (left <= 0) return UNLOCKING_LABEL;
  if (left < HOUR_MS) return 'Unlocks soon';
  const days = localDay(releaseAt, offset) - localDay(now, offset);
  if (days >= 2) return `Unlocks in ${days} days`;
  if (days === 1) return 'Unlocks tomorrow';
  const hour = localHour(releaseAt, offset);
  if (hour >= TONIGHT_FROM_HOUR) return 'Unlocks tonight';
  return hour < AFTERNOON_FROM_HOUR ? 'Unlocks this morning' : 'Unlocks this afternoon';
}

/** How long until the wording could change next: at most a minute. */
export const COUNTDOWN_TICK_MS = 60_000;
