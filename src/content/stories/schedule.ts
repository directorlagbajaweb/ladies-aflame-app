// The release schedule, the same as scripts/build-stories.py: stories unlock
// at 05:00 in Lagos, which is 04:00 UTC all year (Lagos has no daylight
// saving), on Mondays, Thursdays and Saturdays. On launch day (Friday
// 1 January 2027) up to six unlock together, a second apart.

export const LAGOS_OFFSET_MINUTES = 60;
export const RELEASE_HOUR_LAGOS = 5;
export const LAUNCH_DATE = '2027-01-01';
/** Days of the week as Date.getUTCDay() counts them: Monday, Thursday, Saturday. */
export const RELEASE_WEEKDAYS: readonly number[] = [1, 4, 6];

export const SCHEDULE_LINE = 'New Bible stories every Monday, Thursday and Saturday.';

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Midnight UTC of a "YYYY-MM-DD" key, or null if it isn't a real date. */
export function dateKeyToUtc(key: string): number | null {
  const m = DATE_KEY.exec(key);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(t).toISOString().slice(0, 10) === key ? t : null;
}

function utcToDateKey(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

/** The date in Lagos at an instant, "YYYY-MM-DD". */
export function lagosDateKey(instant: number): string {
  return utcToDateKey(instant + LAGOS_OFFSET_MINUTES * 60_000);
}

/** When a story dated `dateKey` (a Lagos date) unlocks. */
export function releaseMoment(dateKey: string, launchOrder?: number): number {
  const midnight = dateKeyToUtc(dateKey);
  if (midnight === null) throw new Error(`Not a date: ${dateKey}`);
  const local = midnight + RELEASE_HOUR_LAGOS * 3_600_000 - LAGOS_OFFSET_MINUTES * 60_000;
  return launchOrder === undefined ? local : local + (launchOrder - 1) * 1000;
}

/** A Monday, Thursday or Saturday from launch on, or launch day itself. */
export function isReleaseDate(dateKey: string): boolean {
  const t = dateKeyToUtc(dateKey);
  if (t === null || dateKey < LAUNCH_DATE) return false;
  return dateKey === LAUNCH_DATE || RELEASE_WEEKDAYS.includes(new Date(t).getUTCDay());
}

/** The first release date whose 05:00 Lagos is after `instant` (launch day at the earliest). */
export function nextReleaseDate(instant: number): string {
  let key = lagosDateKey(instant);
  if (key < LAUNCH_DATE) key = LAUNCH_DATE;
  for (let i = 0; i < 8; i++) {
    if (isReleaseDate(key) && releaseMoment(key) > instant) return key;
    key = utcToDateKey(dateKeyToUtc(key)! + DAY_MS);
  }
  return key; // unreachable: a release day comes within a week
}

/**
 * A card's date, "Monday 4 January". The year is added when it isn't the
 * current year (`todayKey`'s), so last year's stories say so.
 */
export function formatStoryDate(dateKey: string, todayKey: string): string {
  const t = dateKeyToUtc(dateKey);
  if (t === null) return dateKey;
  const d = new Date(t);
  const base = `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return dateKey.slice(0, 4) === todayKey.slice(0, 4) ? base : `${base} ${d.getUTCFullYear()}`;
}

/** Today's date on the phone, "YYYY-MM-DD", for formatStoryDate's year. */
export function localDateKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
