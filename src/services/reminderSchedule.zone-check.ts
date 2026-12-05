import { addDays, toDateKey } from '@/services/streak';

import { localMoment, planReminders, reminderTrigger } from './reminderSchedule';

// reminderSchedule takes date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/*
 * Time-zone checks for reminderSchedule.ts. Not picked up by the normal Jest
 * run: reminderSchedule.test.ts runs this file in a separate Jest process for
 * each zone, with TZ set (see ZONES there).
 */

const ZONE = process.env.TZ ?? '';
const MINUTE = 60_000;

// Every local date from 1 January 2027 to 1 January 2029.
const KEYS: string[] = [];
for (let key = '2027-01-01'; key <= '2029-01-01'; key = addDays(key, 1)) KEYS.push(key);

// Times that hit the daylight-saving changes somewhere (00:00 in Santiago,
// 01:30 and 02:30 in Europe and North America, 02:00 to 03:00 in Australia).
const TIMES: [number, number][] = [
  [0, 0],
  [0, 30],
  [1, 30],
  [2, 0],
  [2, 30],
  [3, 0],
  [6, 0],
  [23, 55],
];

const wall = (d: Date) => [toDateKey(d), d.getHours(), d.getMinutes()].join(' ');

it(`runs in the zone it was asked for (${ZONE})`, () => {
  expect(ZONE).not.toBe('');
  // Local time here matches the zone's own clock (names can be aliases,
  // e.g. Asia/Kolkata reported as Asia/Calcutta).
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  for (const ms of [Date.UTC(2027, 0, 15, 12), Date.UTC(2027, 6, 15, 12)]) {
    const d = new Date(ms);
    const local = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    expect(local).toBe(clock.format(d));
  }
});

it('every reminder lands on its own date, at its time or just after a skipped hour', () => {
  let shifted = 0;
  for (const key of KEYS) {
    for (const [h, m] of TIMES) {
      const moment = localMoment(key, h, m);
      // Always on the date asked for.
      expect([key, h, m, toDateKey(moment)]).toEqual([key, h, m, key]);
      const late = moment.getHours() * 60 + moment.getMinutes() - (h * 60 + m);
      if (late !== 0) {
        // Only when that time does not exist that day: moved forward by the
        // jump (30 or 60 minutes). No minute within three hours shows it.
        shifted += 1;
        expect([key, h, m, [30, 60].includes(late)]).toEqual([key, h, m, true]);
        const asked = `${key} ${h} ${m}`;
        let exists = false;
        for (let i = -180; i <= 180 && !exists; i++) {
          exists = wall(new Date(moment.getTime() + i * MINUTE)) === asked;
        }
        expect([asked, exists]).toEqual([asked, false]);
      } else {
        // A time that happens twice: the first of the two.
        for (const gap of [30, 60]) {
          const earlier = new Date(moment.getTime() - gap * MINUTE);
          expect([key, h, m, gap, wall(earlier) === wall(moment)]).toEqual([key, h, m, gap, false]);
        }
      }
    }
  }
  // Kolkata never changes its clocks; the others skip a time twice in the two years.
  if (ZONE === 'Asia/Kolkata') expect(shifted).toBe(0);
  else expect(shifted).toBeGreaterThan(0);
});

it('a 30-day window planned on any day of the year keeps the chosen local time', () => {
  for (const key of KEYS.slice(0, 366)) {
    const now = localMoment(key, 12, 0);
    const plan = planReminders({ enabled: true, hour: 6, minute: 0 }, now);
    expect(plan).toHaveLength(30);
    expect(plan[0].dateKey).toBe(addDays(key, 1));
    plan.forEach((p, i) => {
      expect(p.dateKey).toBe(addDays(key, i + 1));
      expect(wall(p.at)).toBe(`${p.dateKey} 6 0`);
      // iOS triggers carry the local date and time themselves, whatever the zone.
      const t = reminderTrigger(p, 'ios');
      expect(t).toEqual({
        kind: 'calendar',
        year: Number(p.dateKey.slice(0, 4)),
        month: Number(p.dateKey.slice(5, 7)),
        day: Number(p.dateKey.slice(8, 10)),
        hour: 6,
        minute: 0,
      });
    });
  }
});
