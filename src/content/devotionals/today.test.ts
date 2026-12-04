import { toDateKey } from '@/services/streak';
import {
  CHECK_AFTER_MIDNIGHT_MS,
  createDayClock,
  dayNumberFor,
  dayToShow,
  fromDateKey,
  msUntilNextLocalMidnight,
} from './today';

// today.ts takes its date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('dayNumberFor', () => {
  it.each([
    ['2026-12-02', 1], // before launch
    ['1999-07-15', 1],
    ['2026-12-31', 1],
    ['2027-01-01', 1],
    ['2027-01-31', 31],
    ['2027-02-28', 59],
    ['2027-03-01', 60],
    ['2027-12-14', 348],
    ['2027-12-31', 365],
    ['2028-01-01', 1], // later years repeat by calendar date
    ['2028-02-28', 59],
    ['2028-02-29', 59], // leap day repeats 28 February
    ['2028-03-01', 60],
    ['2028-12-31', 365],
    ['2029-03-01', 60],
    ['2032-02-29', 59],
  ])('%s is Day %i', (key, day) => {
    expect(dayNumberFor(key)).toBe(day);
  });

  it('gives every date of 2027 its own day, 1 to 365 in order', () => {
    const days: number[] = [];
    for (let d = new Date(2027, 0, 1); d.getFullYear() === 2027; d.setDate(d.getDate() + 1)) {
      days.push(dayNumberFor(toDateKey(d)));
    }
    expect(days).toEqual(Array.from({ length: 365 }, (_, i) => i + 1));
  });

  it('falls back to Day 1 for anything that is not a real date', () => {
    for (const bad of ['', '2027-02-30', '2027-13-01', 'tomorrow', '2027-1-1']) {
      expect(dayNumberFor(bad)).toBe(1);
    }
  });
});

describe('msUntilNextLocalMidnight', () => {
  it('counts to the next local midnight', () => {
    expect(msUntilNextLocalMidnight(new Date(2027, 5, 10, 23, 59, 30))).toBe(30_000);
    expect(msUntilNextLocalMidnight(new Date(2027, 11, 31, 23, 0))).toBe(3_600_000);
    // From exactly midnight, the next one is a whole day away.
    const start = fromDateKey('2027-06-10');
    expect(toDateKey(new Date(start.getTime() + msUntilNextLocalMidnight(start)))).toBe('2027-06-11');
  });
});

describe('createDayClock', () => {
  // A hand-driven clock: the time and the single pending timer are explicit.
  function manual(start: Date) {
    let time = start.getTime();
    let pending: { at: number; cb: () => void } | null = null;
    const onChange = jest.fn();
    const clock = createDayClock({
      onChange,
      now: () => new Date(time),
      setTimer: (cb, ms) => {
        pending = { at: time + ms, cb };
        return 1 as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimer: () => {
        pending = null;
      },
    });
    return {
      clock,
      onChange,
      pendingAt: () => pending?.at ?? null,
      // Moves time on, firing the timer if it falls due.
      advance(ms: number) {
        time += ms;
        if (pending && pending.at <= time) {
          const { cb } = pending;
          pending = null;
          cb();
        }
      },
      setTime(t: Date) {
        time = t.getTime();
      },
    };
  }

  it('arms a timer for one second after the next local midnight', () => {
    const start = new Date(2027, 2, 10, 22, 0);
    const m = manual(start);
    expect(m.pendingAt()).toBe(fromDateKey('2027-03-11').getTime() + CHECK_AFTER_MIDNIGHT_MS);
    expect(m.clock.dateKey()).toBe('2027-03-10');
  });

  it('changes day at midnight and re-arms for the next one', () => {
    const m = manual(new Date(2027, 11, 31, 23, 59, 0));
    m.advance(59_000);
    expect(m.onChange).not.toHaveBeenCalled();
    m.advance(2_000);
    expect(m.onChange).toHaveBeenCalledWith('2028-01-01');
    expect(dayNumberFor(m.clock.dateKey())).toBe(1);
    expect(m.pendingAt()).toBe(fromDateKey('2028-01-02').getTime() + CHECK_AFTER_MIDNIGHT_MS);
  });

  it('check() picks up a day missed while the app was suspended', () => {
    const m = manual(new Date(2027, 4, 1, 21, 0));
    m.setTime(new Date(2027, 4, 3, 8, 0)); // no timer ran in between
    m.clock.check();
    expect(m.onChange).toHaveBeenCalledTimes(1);
    expect(m.onChange).toHaveBeenCalledWith('2027-05-03');
    expect(m.pendingAt()).toBe(fromDateKey('2027-05-04').getTime() + CHECK_AFTER_MIDNIGHT_MS);
    m.clock.check(); // same day: no second call
    expect(m.onChange).toHaveBeenCalledTimes(1);
  });

  it('reports at once when the caller is showing an older day', () => {
    const onChange = jest.fn();
    const clock = createDayClock({
      onChange,
      initialKey: '2027-04-01',
      now: () => new Date(2027, 3, 2, 0, 0, 5),
      setTimer: () => 0 as unknown as ReturnType<typeof setTimeout>,
      clearTimer: () => {},
    });
    expect(onChange).toHaveBeenCalledWith('2027-04-02');
    clock.stop();
  });

  it('stop() clears the timer and later checks do nothing', () => {
    const m = manual(new Date(2027, 0, 1, 12, 0));
    m.clock.stop();
    expect(m.pendingAt()).toBeNull();
    m.setTime(new Date(2027, 0, 5, 12, 0));
    m.clock.check();
    expect(m.onChange).not.toHaveBeenCalled();
  });

  it('rolls over from 31 December to 1 January with real (fake) timers', () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date(2027, 11, 31, 23, 59, 30));
      const onChange = jest.fn();
      const clock = createDayClock({ onChange });
      jest.advanceTimersByTime(29_999);
      expect(onChange).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1 + CHECK_AFTER_MIDNIGHT_MS);
      expect(onChange).toHaveBeenCalledWith('2028-01-01');
      // And again the next night, without any other call.
      jest.advanceTimersByTime(24 * 3_600_000);
      expect(onChange).toHaveBeenLastCalledWith('2028-01-02');
      clock.stop();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});

// Node reads TZ once per process, and Jest cannot change it for a test file,
// so the time-zone checks run in a separate Jest process per zone.
const ZONES = [
  'Europe/London', // daylight saving, March and October
  'America/New_York', // daylight saving, March and November
  'America/Santiago', // the spring change skips midnight itself
  'Pacific/Kiritimati', // UTC+14
  'Pacific/Pago_Pago', // UTC-11
  'Asia/Kolkata', // UTC+5:30
  'Australia/Lord_Howe', // 30-minute daylight saving
];

// Node built-ins, typed by hand: the app's tsconfig has no Node types (as in bible.test.ts).
declare const __dirname: string;
type ExecFile = (
  file: string,
  args: string[],
  options: { cwd: string; env: Record<string, string | undefined>; timeout: number },
  callback: (error: Error | null, stdout: string, stderr: string) => void
) => void;
const { execFile } = require('child_process') as { execFile: ExecFile };
const { join } = require('path') as { join: (...parts: string[]) => string };

const ROOT = join(__dirname, '..', '..', '..');

function runZone(zone: string): Promise<{ zone: string; ok: boolean; output: string }> {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [
        join(ROOT, 'node_modules', 'jest', 'bin', 'jest.js'),
        '--ci',
        '--runInBand',
        '--testMatch',
        '**/src/content/devotionals/today.zone-check.ts',
      ],
      { cwd: ROOT, env: { ...process.env, TZ: zone }, timeout: 120_000 },
      (error, stdout, stderr) => resolve({ zone, ok: !error, output: `${stdout}\n${stderr}` })
    );
  });
}

it('day selection and the midnight rollover hold in other time zones', async () => {
  const results = await Promise.all(ZONES.map(runZone));
  for (const r of results) {
    // On failure, the zone's own Jest output is shown.
    expect([r.zone, r.ok ? 'passed' : r.output]).toEqual([r.zone, 'passed']);
    expect([r.zone, /Tests:\s+\d+ passed, \d+ total/.test(r.output)]).toEqual([r.zone, true]);
  }
}, 180_000);

describe('dayToShow (Home, Read and new journal entries)', () => {
  it('follows the real date when no preview day is chosen', () => {
    expect(dayToShow(null, '2027-01-13')).toBe(13);
    expect(dayToShow(null, '2026-12-04')).toBe(1);
    expect(dayToShow(null, toDateKey(new Date(2027, 11, 31, 23, 59)))).toBe(365);
  });

  it('uses the preview day when one is chosen', () => {
    expect(dayToShow(63, '2027-01-13')).toBe(63);
    expect(dayToShow(1, '2027-12-31')).toBe(1);
  });
});
