import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * Streak. A day counts when the person opens the Prayer screen or the Read
 * screen that day, by the phone's local calendar date (useCountToday).
 *
 * Dates are calendar days written as "YYYY-MM-DD" and compared as strings,
 * never as milliseconds, so time zones and daylight saving can't shift them.
 * The logic below is pure: "today" is always passed in.
 *
 * The completed dates are stored in AsyncStorage. They contain no journal text,
 * so they are not encrypted. Nothing here is logged or sent anywhere; copying
 * the dates to a signed-in account is streakSync.ts.
 */

export const STREAK_KEY = 'ladiesaflame.streak';
export const MAX_STORED_DAYS = 400;

export type DateKey = string; // "YYYY-MM-DD"

const KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The local calendar date of a moment, as "YYYY-MM-DD". */
export function toDateKey(date: Date): DateKey {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** True for a real calendar date written as "YYYY-MM-DD" (rejects 2026-02-30). */
export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string') return false;
  const m = KEY_PATTERN.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  return check.getUTCFullYear() === y && check.getUTCMonth() === mo - 1 && check.getUTCDate() === d;
}

// Day arithmetic on the calendar date alone, done in UTC where every day is
// exactly one day long, so daylight saving never skips or repeats a date.
function toUtc(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const fromUtc = (date: Date): DateKey =>
  `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

export function addDays(key: DateKey, days: number): DateKey {
  const date = toUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/**
 * Consecutive completed days ending today. If today isn't done yet, the count
 * ends yesterday instead, so the streak doesn't drop to 0 every morning.
 * Future dates are ignored.
 */
export function currentStreak(done: Iterable<DateKey>, today: DateKey): number {
  const days = new Set([...done].filter((d) => d <= today));
  let day = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export type WeekDay = {
  key: DateKey;
  /** "M", "T", ... as on the Home row. */
  letter: string;
  name: string;
  isToday: boolean;
  done: boolean;
};

/** The Monday-to-Sunday week that contains today. */
export function weekOf(today: DateKey, done: Iterable<DateKey>): WeekDay[] {
  const days = new Set(done);
  const mondayOffset = (toUtc(today).getUTCDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -mondayOffset);
  return DAY_NAMES.map((name, i) => {
    const key = addDays(monday, i);
    return { key, letter: name[0], name, isToday: key === today, done: days.has(key) && key <= today };
  });
}

/** Adds today to the list: no duplicates, oldest first, at most the last 400. */
export function withDay(done: DateKey[], today: DateKey): DateKey[] {
  const all = [...new Set([...done.filter(isDateKey), today])].sort();
  return all.slice(-MAX_STORED_DAYS);
}

// Storage. Any failure means "no days": the app carries on and shows 0.

const listeners = new Set<() => void>();

/** Called whenever the saved days change (a day counted, a sync, a wipe). */
export function subscribeStreak(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

// One change at a time, so a day counted while a sync is merging is never lost.
let lock: Promise<unknown> = Promise.resolve();

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const run = lock.then(task, task);
  lock = run.catch(() => {});
  return run;
}

export async function loadDoneDays(): Promise<DateKey[]> {
  try {
    const raw = await AsyncStorage.getItem(STREAK_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isDateKey) : [];
  } catch {
    return [];
  }
}

/**
 * Reads the saved days, passes them to `change`, and saves what it returns
 * (null: nothing to save). Resolves the saved days, or null when nothing was
 * saved. Throws if saving fails.
 */
export function updateDoneDays(change: (done: DateKey[]) => DateKey[] | null): Promise<DateKey[] | null> {
  return withLock(async () => {
    const next = change(await loadDoneDays());
    if (next === null) return null;
    await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(next));
    notify();
    return next;
  });
}

/** Forgets every counted day on this phone (after Delete account). */
export function clearDoneDays(): Promise<void> {
  return withLock(async () => {
    try {
      await AsyncStorage.removeItem(STREAK_KEY);
    } finally {
      notify();
    }
  });
}

/** Records that Prayer or Read was opened today. Safe to call repeatedly. */
export async function markDayDone(today: DateKey): Promise<void> {
  try {
    await updateDoneDays((done) => (done.includes(today) ? null : withDay(done, today)));
  } catch {
    // Storage failed: the streak simply isn't recorded.
  }
}

/**
 * Counts the real date of `now` for the streak, unless a development preview
 * day is active (`previewDay` not null): the preview only changes which
 * devotional is shown, so nothing is written then. Resolves true when it
 * wrote (or the day was already counted), false when it skipped.
 */
export async function countToday(
  previewDay: number | null,
  now: Date = new Date(),
  mark: (today: DateKey) => Promise<void> = markDayDone
): Promise<boolean> {
  if (previewDay !== null) return false;
  await mark(toDateKey(now));
  return true;
}
