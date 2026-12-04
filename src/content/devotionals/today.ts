import { isDateKey, toDateKey, type DateKey } from '@/services/streak';

/*
 * Which devotional is today's. Pure, apart from the clock, whose time and
 * timer are passed in so tests can drive them.
 *
 * The day comes from the phone's local calendar date ("YYYY-MM-DD", as the
 * streak uses), never from milliseconds, so time zones and daylight saving
 * cannot shift it:
 *   - before 1 January 2027: Day 1;
 *   - 1 January 2027 is Day 1 and 31 December 2027 is Day 365;
 *   - later years repeat by calendar date, as if every year had 365 days,
 *     with 29 February repeating Day 59 (28 February).
 */

export const FIRST_DAY: DateKey = '2027-01-01';

// Days before the first of each month in a 365-day year.
const DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** The devotional day (1 to 365) for a local calendar date. Day 1 if the key is not a real date. */
export function dayNumberFor(dateKey: DateKey): number {
  if (!isDateKey(dateKey) || dateKey < FIRST_DAY) return 1;
  const month = Number(dateKey.slice(5, 7));
  const day = Number(dateKey.slice(8, 10));
  if (month === 2 && day === 29) return 59;
  return DAYS_BEFORE_MONTH[month - 1] + day;
}

/**
 * The day to show: the development preview day when one is chosen (TEMP DEV,
 * About screen), otherwise the day for the real local date.
 */
export function dayToShow(previewDay: number | null, dateKey: DateKey): number {
  return previewDay ?? dayNumberFor(dateKey);
}

/** The local midnight that starts a calendar date. */
export function fromDateKey(dateKey: DateKey): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Milliseconds from `now` to the start of the next local calendar day. Built
 * from the local date, so a 23- or 25-hour day is handled, and where a clock
 * change skips midnight the next day starts at the first moment that exists.
 */
export function msUntilNextLocalMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/** How long after midnight the clock checks, so it never fires a moment early. */
export const CHECK_AFTER_MIDNIGHT_MS = 1000;

type TimerId = ReturnType<typeof setTimeout>;

export type DayClockOptions = {
  /** Called with the new date key whenever the local date changes. */
  onChange: (dateKey: DateKey) => void;
  /** The date key the caller is showing now; defaults to today's. */
  initialKey?: DateKey;
  now?: () => Date;
  setTimer?: (callback: () => void, ms: number) => TimerId;
  clearTimer?: (id: TimerId) => void;
};

export type DayClock = {
  /** Re-reads the date (on focus, on return to the foreground) and re-arms the timer. */
  check: () => void;
  /** The date key last seen. */
  dateKey: () => DateKey;
  /** Clears the timer. The clock does nothing after this. */
  stop: () => void;
};

/**
 * Watches for the local date to change: a timer one second after the next
 * local midnight, re-armed after every check. Timers do not run while the app
 * is suspended, so the caller also calls check() when the app comes back.
 */
export function createDayClock({
  onChange,
  initialKey,
  now = () => new Date(),
  setTimer = (cb, ms) => setTimeout(cb, ms),
  clearTimer = (id) => clearTimeout(id),
}: DayClockOptions): DayClock {
  let current: DateKey = initialKey ?? toDateKey(now());
  let timer: TimerId | null = null;
  let stopped = false;

  const arm = () => {
    if (timer !== null) clearTimer(timer);
    timer = setTimer(check, msUntilNextLocalMidnight(now()) + CHECK_AFTER_MIDNIGHT_MS);
  };

  function check() {
    if (stopped) return;
    const key = toDateKey(now());
    if (key !== current) {
      current = key;
      onChange(key);
    }
    arm();
  }

  check();
  return {
    check,
    dateKey: () => current,
    stop: () => {
      stopped = true;
      if (timer !== null) clearTimer(timer);
      timer = null;
    },
  };
}
