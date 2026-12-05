import { dayNumberFor } from '@/content/devotionals/today';
import { addDays, toDateKey } from '@/services/streak';

import {
  isOurs,
  localMoment,
  ourIdentifiers,
  permissionOutcome,
  planReminders,
  reconcile,
  REMINDER_SOURCE,
  REMINDER_URL,
  REMINDER_WINDOW,
  reminderBody,
  reminderData,
  reminderTrigger,
  routeForResponse,
  type PlannedReminder,
  type ScheduledRef,
} from './reminderSchedule';

// reminderSchedule takes date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const ON_6AM = { enabled: true, hour: 6, minute: 0 };
const at = (y: number, m: number, d: number, h = 12, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s);

/** What getAllScheduledNotificationsAsync would list for these plans. */
const asScheduled = (plans: PlannedReminder[]): ScheduledRef[] =>
  plans.map((p) => ({ identifier: p.id, data: reminderData(p) }));

const FOREIGN: ScheduledRef = { identifier: 'someone-else', data: { source: 'other' } };
const NO_DATA: ScheduledRef = { identifier: 'no-data', data: null };

describe('planReminders (the 30-day window)', () => {
  it('plans nothing while reminders are off', () => {
    expect(planReminders({ ...ON_6AM, enabled: false }, at(2027, 1, 13))).toEqual([]);
  });

  it('plans 30 consecutive days at the chosen local time', () => {
    const plan = planReminders(ON_6AM, at(2027, 1, 13, 5));
    expect(plan).toHaveLength(REMINDER_WINDOW);
    expect(REMINDER_WINDOW).toBe(30);
    plan.forEach((p, i) => {
      expect(p.dateKey).toBe(addDays('2027-01-13', i));
      expect([p.at.getHours(), p.at.getMinutes()]).toEqual([6, 0]);
      expect(toDateKey(p.at)).toBe(p.dateKey);
    });
    expect(new Set(plan.map((p) => p.id)).size).toBe(30);
  });

  it('starts today only while the time is still ahead', () => {
    expect(planReminders(ON_6AM, at(2027, 1, 13, 5, 59, 59))[0].dateKey).toBe('2027-01-13');
    // Exactly 6:00 is no longer ahead.
    expect(planReminders(ON_6AM, at(2027, 1, 13, 6, 0, 0))[0].dateKey).toBe('2027-01-14');
    expect(planReminders(ON_6AM, at(2027, 1, 13, 23, 59))[0].dateKey).toBe('2027-01-14');
    const late = { enabled: true, hour: 23, minute: 55 };
    expect(planReminders(late, at(2027, 1, 13, 23, 50))[0].dateKey).toBe('2027-01-13');
  });

  it('crosses months, the new year and a leap day', () => {
    const plan = planReminders(ON_6AM, at(2027, 12, 20));
    expect(plan[0].dateKey).toBe('2027-12-21');
    expect(plan.map((p) => p.dateKey)).toContain('2027-12-31');
    expect(plan[29].dateKey).toBe('2028-01-19');
    const leap = planReminders(ON_6AM, at(2028, 2, 20)).find((p) => p.dateKey === '2028-02-29');
    expect(leap?.day).toBe(59);
  });

  it('gives each date its own devotional, by the real date', () => {
    for (const p of planReminders(ON_6AM, at(2027, 3, 1))) {
      expect(p.day).toBe(dayNumberFor(p.dateKey));
      expect(p.body).toBe(reminderBody(p.dateKey).body);
    }
  });
});

describe('notification text', () => {
  it('reads "Day N: <that day\'s title>"', () => {
    expect(reminderBody('2027-01-01').body).toBe('Day 1: God Is Still Working');
    expect(reminderBody('2027-01-13').body).toBe('Day 13: When God Gives You Another Chance');
    expect(reminderBody('2027-03-04').body).toMatch(/^Day 63: \S/);
    expect(reminderBody('2027-12-31').body).toMatch(/^Day 365: \S/);
  });

  it('uses Day 1 before the first day of 2027', () => {
    expect(reminderBody('2026-12-04')).toEqual({ day: 1, body: 'Day 1: God Is Still Working' });
  });

  it('tags every notification as ours, with the Read screen as its destination', () => {
    const [p] = planReminders(ON_6AM, at(2027, 1, 13, 5));
    expect(reminderData(p)).toEqual({ source: REMINDER_SOURCE, key: p.key, url: '/today' });
    expect(p.id).toBe(`${REMINDER_SOURCE}:2027-01-13`);
  });
});

describe('reconcile (re-planning)', () => {
  const now = at(2027, 1, 13, 5);
  const plan = planReminders(ON_6AM, now);

  it('adds the whole window when nothing is scheduled', () => {
    const { cancel, add } = reconcile([], plan);
    expect(cancel).toEqual([]);
    expect(add).toHaveLength(30);
  });

  it('does nothing when the window is already scheduled', () => {
    expect(reconcile([...asScheduled(plan), FOREIGN], plan)).toEqual({ cancel: [], add: [] });
  });

  it('rolls the window forward a day: cancels nothing still wanted, adds the new last day', () => {
    // The next day, after yesterday's reminder fired (it is no longer pending).
    const tomorrow = planReminders(ON_6AM, at(2027, 1, 14, 5));
    const { cancel, add } = reconcile(asScheduled(plan.slice(1)), tomorrow);
    expect(cancel).toEqual([]);
    expect(add.map((p) => p.dateKey)).toEqual(['2027-02-12']);
  });

  it('replaces all 30 when the time changes', () => {
    const at7 = planReminders({ ...ON_6AM, hour: 7 }, now);
    const { cancel, add } = reconcile(asScheduled(plan), at7);
    expect(cancel).toHaveLength(30);
    expect(add).toHaveLength(30);
  });

  it('cancels ours when reminders are off, and never anyone else\'s', () => {
    const { cancel, add } = reconcile([FOREIGN, ...asScheduled(plan), NO_DATA], []);
    expect(cancel).toHaveLength(30);
    expect(cancel).not.toContain('someone-else');
    expect(cancel).not.toContain('no-data');
    expect(add).toEqual([]);
  });

  it('cleans up duplicates and stray notifications of ours', () => {
    const stray = { identifier: 'old', data: { source: REMINDER_SOURCE, key: 'old key' } };
    const noKey = { identifier: 'nokey', data: { source: REMINDER_SOURCE } };
    const dupe = { identifier: 'dupe', data: reminderData(plan[3]) };
    const { cancel, add } = reconcile([...asScheduled(plan), stray, noKey, dupe], plan);
    expect(cancel.sort()).toEqual(['dupe', 'nokey', 'old']);
    expect(add).toEqual([]);
  });

  it('never leaves more than 30 of ours', () => {
    const existing = [...asScheduled(plan), ...asScheduled(plan), FOREIGN];
    const { cancel, add } = reconcile(existing, plan);
    expect(existing.filter(isOurs).length - cancel.length + add.length).toBe(30);
  });

  it('lists only our identifiers for turning reminders off', () => {
    expect(ourIdentifiers([FOREIGN, ...asScheduled(plan.slice(0, 2)), NO_DATA])).toEqual(
      plan.slice(0, 2).map((p) => p.id)
    );
  });
});

describe('triggers', () => {
  const [p] = planReminders({ enabled: true, hour: 21, minute: 35 }, at(2027, 1, 13, 5));

  it('iOS: a one-off calendar trigger with 1-based month and no time zone', () => {
    expect(reminderTrigger(p, 'ios')).toEqual({
      kind: 'calendar',
      year: 2027,
      month: 1,
      day: 13,
      hour: 21,
      minute: 35,
    });
  });

  it('Android: a date trigger at the planned moment, on our channel', () => {
    expect(reminderTrigger(p, 'android')).toEqual({
      kind: 'date',
      timestamp: at(2027, 1, 13, 21, 35).getTime(),
      channelId: 'daily-devotional',
    });
  });

  it('localMoment builds the local time of a date', () => {
    expect(localMoment('2027-07-04', 0, 5).getTime()).toBe(at(2027, 7, 4, 0, 5).getTime());
  });
});

describe('permissionOutcome', () => {
  it.each([
    [{ granted: true, canAskAgain: true }, 'granted'],
    [{ granted: false, canAskAgain: true, iosStatus: 3 }, 'granted'], // provisional
    [{ granted: false, canAskAgain: true, iosStatus: 4 }, 'granted'], // ephemeral
    [{ granted: false, canAskAgain: true, iosStatus: 0 }, 'ask'],
    [{ granted: false, canAskAgain: false, iosStatus: 1 }, 'denied'],
    [{ granted: false, canAskAgain: false }, 'denied'],
  ] as const)('%j is %s', (state, outcome) => {
    expect(permissionOutcome(state)).toBe(outcome);
  });
});

describe('routeForResponse (tapping a notification)', () => {
  it('opens Read for our reminders only', () => {
    expect(routeForResponse({ source: REMINDER_SOURCE, url: REMINDER_URL })).toBe('/today');
    expect(routeForResponse({ source: REMINDER_SOURCE, url: '/somewhere-else' })).toBeNull();
    expect(routeForResponse({ source: 'other', url: REMINDER_URL })).toBeNull();
    expect(routeForResponse(null)).toBeNull();
    expect(routeForResponse(undefined)).toBeNull();
  });
});

// ---- Time zones: reminderSchedule.zone-check.ts, once per zone in its own
// Jest process (Node reads TZ once per process), as today.test.ts does.

const ZONES = [
  'Europe/London', // daylight saving, March and October
  'America/New_York', // daylight saving, March and November
  'America/Santiago', // the spring change skips midnight itself
  'Australia/Sydney', // southern daylight saving, October and April
  'Asia/Kolkata', // UTC+5:30, no daylight saving
  'Australia/Lord_Howe', // 30-minute daylight saving
];

declare const __dirname: string;
type ExecFile = (
  file: string,
  args: string[],
  options: { cwd: string; env: Record<string, string | undefined>; timeout: number },
  callback: (error: Error | null, stdout: string, stderr: string) => void
) => void;
const { execFile } = require('child_process') as { execFile: ExecFile };
const { join } = require('path') as { join: (...parts: string[]) => string };

const ROOT = join(__dirname, '..', '..');

function runZone(zone: string): Promise<{ zone: string; ok: boolean; output: string }> {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [
        join(ROOT, 'node_modules', 'jest', 'bin', 'jest.js'),
        '--ci',
        '--runInBand',
        '--testMatch',
        '**/src/services/reminderSchedule.zone-check.ts',
      ],
      { cwd: ROOT, env: { ...process.env, TZ: zone }, timeout: 120_000 },
      (error, stdout, stderr) => resolve({ zone, ok: !error, output: `${stdout}\n${stderr}` })
    );
  });
}

it('reminders keep their local time through daylight saving in other time zones', async () => {
  const results = await Promise.all(ZONES.map(runZone));
  for (const r of results) {
    expect([r.zone, r.ok ? 'passed' : r.output]).toEqual([r.zone, 'passed']);
    expect([r.zone, /Tests:\s+\d+ passed, \d+ total/.test(r.output)]).toEqual([r.zone, true]);
  }
}, 180_000);
