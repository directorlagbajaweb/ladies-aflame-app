import { toDateKey } from '@/services/streak';
import {
  CHECK_AFTER_MIDNIGHT_MS,
  createDayClock,
  dayNumberFor,
  fromDateKey,
  msUntilNextLocalMidnight,
} from './today';

// today.ts takes its date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/*
 * Time-zone checks for today.ts. Not picked up by the normal Jest run: Node
 * reads TZ once per process, so today.test.ts runs this file in a separate
 * Jest process for each zone, with TZ set (see ZONES there).
 */

const ZONE = process.env.TZ ?? '';
const HOUR = 3_600_000;

// Every local date of 2027, plus the first days of 2028.
const KEYS: string[] = [];
for (let d = new Date(Date.UTC(2027, 0, 1)); d < new Date(Date.UTC(2028, 0, 3)); d.setUTCDate(d.getUTCDate() + 1)) {
  KEYS.push(d.toISOString().slice(0, 10));
}

// Instants (UTC) just before and at local midnight, with the expected local
// date and day, for zones far from the machine's own.
const BOUNDARIES: Record<string, [string, string, number][]> = {
  'Pacific/Kiritimati': [
    ['2027-12-31T09:59:59Z', '2027-12-31', 365],
    ['2027-12-31T10:00:00Z', '2028-01-01', 1],
  ],
  'Pacific/Pago_Pago': [
    ['2028-01-01T10:59:59Z', '2027-12-31', 365],
    ['2028-01-01T11:00:00Z', '2028-01-01', 1],
  ],
  'Asia/Kolkata': [
    ['2027-03-01T18:29:59Z', '2027-03-01', 60],
    ['2027-03-01T18:30:00Z', '2027-03-02', 61],
  ],
  'Europe/London': [
    ['2027-06-30T22:59:59Z', '2027-06-30', 181],
    ['2027-06-30T23:00:00Z', '2027-07-01', 182],
  ],
  'America/New_York': [
    ['2028-02-29T04:59:59Z', '2028-02-28', 59],
    ['2028-02-29T05:00:00Z', '2028-02-29', 59],
    ['2028-03-01T05:00:00Z', '2028-03-01', 60],
  ],
};

// Zones whose clocks change: the lengths of their local days in 2027.
const DAY_LENGTHS: Record<string, number[]> = {
  'Europe/London': [23, 24, 25],
  'America/New_York': [23, 24, 25],
  'America/Santiago': [23, 24, 25],
  'Australia/Lord_Howe': [23.5, 24, 24.5],
};

describe(`time zone ${ZONE}`, () => {
  it('runs in the zone it was started for', () => {
    expect(ZONE).not.toBe('');
    // ICU may report a zone by its older name (Asia/Kolkata as Asia/Calcutta).
    const ALIASES: Record<string, string> = { 'Asia/Kolkata': 'Asia/Calcutta' };
    expect([ZONE, ALIASES[ZONE]]).toContain(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('the next day starts exactly when msUntilNextLocalMidnight says, every hour of the year', () => {
    for (const key of KEYS.slice(0, -1)) {
      const start = fromDateKey(key);
      expect(toDateKey(start)).toBe(key);
      for (let h = 0; h < 24; h += 1) {
        const now = new Date(start.getTime() + h * HOUR + 17 * 60_000);
        if (toDateKey(now) !== key) continue; // a short day has fewer hours
        const ms = msUntilNextLocalMidnight(now);
        expect(ms).toBeGreaterThan(0);
        // One millisecond before: still today. At the moment: tomorrow.
        expect(toDateKey(new Date(now.getTime() + ms - 1))).toBe(key);
        expect(toDateKey(new Date(now.getTime() + ms))).toBe(KEYS[KEYS.indexOf(key) + 1]);
      }
    }
  });

  it('every date of the year gets the right day number', () => {
    KEYS.forEach((key, i) => {
      if (key.startsWith('2027')) expect(dayNumberFor(toDateKey(fromDateKey(key)))).toBe(i + 1);
    });
  });

  if (BOUNDARIES[ZONE]) {
    it('local midnight boundaries', () => {
      for (const [instant, key, day] of BOUNDARIES[ZONE]) {
        const local = toDateKey(new Date(instant));
        expect([instant, local, dayNumberFor(local)]).toEqual([instant, key, day]);
      }
    });
  }

  if (DAY_LENGTHS[ZONE]) {
    it('has short and long days, so daylight saving is really exercised', () => {
      const lengths = new Set(
        KEYS.slice(0, 365).map((key) => msUntilNextLocalMidnight(fromDateKey(key)) / HOUR)
      );
      expect([...lengths].sort((a, b) => a - b)).toEqual(DAY_LENGTHS[ZONE]);
    });

    it('the clock rolls over at midnight on the nights the clocks change', () => {
      jest.useFakeTimers();
      try {
        const changes = KEYS.slice(0, 365).filter(
          (key) => msUntilNextLocalMidnight(fromDateKey(key)) !== 24 * HOUR
        );
        expect(changes.length).toBeGreaterThanOrEqual(2);
        for (const key of changes) {
          const next = KEYS[KEYS.indexOf(key) + 1];
          const nextStart = fromDateKey(next);
          jest.setSystemTime(nextStart.getTime() - 30_000);
          const onChange = jest.fn();
          const clock = createDayClock({ onChange });
          jest.advanceTimersByTime(29_000);
          expect(onChange).not.toHaveBeenCalled();
          jest.advanceTimersByTime(1_000 + CHECK_AFTER_MIDNIGHT_MS);
          expect([key, onChange.mock.calls]).toEqual([key, [[next]]]);
          clock.stop();
        }
      } finally {
        jest.useRealTimers();
      }
    });
  }
});
