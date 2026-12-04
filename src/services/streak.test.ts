import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  addDays,
  countToday,
  currentStreak,
  isDateKey,
  loadDoneDays,
  markDayDone,
  MAX_STORED_DAYS,
  STREAK_KEY,
  toDateKey,
  weekOf,
  withDay,
} from './streak';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(() => AsyncStorage.clear());

describe('calendar dates', () => {
  it('uses the local calendar date, not the UTC one', () => {
    // 23:30 local time on 1 March is still 1 March, whatever the time zone.
    expect(toDateKey(new Date(2027, 2, 1, 23, 30))).toBe('2027-03-01');
    expect(toDateKey(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  });

  it('steps across month, year, leap day and daylight-saving dates', () => {
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    // Clocks change on these days in the UK and the US; each is still one day.
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(addDays('2027-03-14', -1)).toBe('2027-03-13');
    expect(addDays('2027-10-31', 1)).toBe('2027-11-01');
  });

  it('accepts only real dates', () => {
    expect(isDateKey('2027-02-28')).toBe(true);
    expect(isDateKey('2027-02-29')).toBe(false);
    expect(isDateKey('2027-2-1')).toBe(false);
    expect(isDateKey(20270101)).toBe(false);
  });
});

describe('currentStreak', () => {
  const today = '2027-01-10';

  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2027-01-08', '2027-01-09', '2027-01-10'], today)).toBe(3);
  });

  it('counts back from yesterday when today is not done yet', () => {
    expect(currentStreak(['2027-01-08', '2027-01-09'], today)).toBe(2);
  });

  it('is 0 when both today and yesterday were missed', () => {
    expect(currentStreak(['2027-01-07', '2027-01-08'], today)).toBe(0);
    expect(currentStreak([], today)).toBe(0);
  });

  it('stops at a gap', () => {
    expect(currentStreak(['2027-01-06', '2027-01-08', '2027-01-09', '2027-01-10'], today)).toBe(3);
  });

  it('ignores future dates and duplicates', () => {
    expect(currentStreak(['2027-01-10', '2027-01-11', '2027-01-12'], today)).toBe(1);
    expect(currentStreak(['2027-01-10', '2027-01-10'], today)).toBe(1);
  });

  it('counts streaks of 1, 2 and 7 days', () => {
    const run = (n: number) => Array.from({ length: n }, (_, i) => addDays(today, -i));
    expect(currentStreak(run(1), today)).toBe(1);
    expect(currentStreak(run(2), today)).toBe(2);
    expect(currentStreak(run(7), today)).toBe(7);
  });

  it('resets to 0 after a gap of a missed day', () => {
    // Last done two days ago: yesterday was missed, so the streak is over.
    expect(currentStreak(['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'], today)).toBe(0);
  });

  it('counts a day recorded twice only once', () => {
    expect(currentStreak(withDay(withDay([], today), today), today)).toBe(1);
    expect(withDay([today], today)).toEqual([today]);
  });

  it('runs across a month end', () => {
    expect(currentStreak(['2027-01-30', '2027-01-31', '2027-02-01'], '2027-02-01')).toBe(3);
  });

  it('runs across a leap day', () => {
    expect(currentStreak(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01')).toBe(3);
    // 2027 has no 29 February: 28 February and 1 March are consecutive.
    expect(currentStreak(['2027-02-28', '2027-03-01'], '2027-03-01')).toBe(2);
  });

  it('runs across a new year', () => {
    expect(currentStreak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toBe(3);
  });
});

describe('weekOf', () => {
  it('runs Monday to Sunday and marks today and done days', () => {
    // Friday 1 January 2027.
    const week = weekOf('2027-01-01', ['2026-12-28', '2027-01-01']);
    expect(week.map((d) => d.letter).join('')).toBe('MTWTFSS');
    expect(week[0].key).toBe('2026-12-28');
    expect(week[6].key).toBe('2027-01-03');
    expect(week.filter((d) => d.isToday).map((d) => d.name)).toEqual(['Friday']);
    expect(week.filter((d) => d.done).map((d) => d.name)).toEqual(['Monday', 'Friday']);
  });

  it.each([
    ['Monday', '2027-01-04', 0],
    ['Wednesday', '2027-01-06', 2],
    ['Sunday', '2027-01-10', 6],
  ])('builds Monday to Sunday when today is a %s', (_, today, index) => {
    const week = weekOf(today, [today]);
    expect(week.map((d) => d.key)).toEqual([
      '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10',
    ]);
    expect(week.map((d) => d.name)).toEqual([
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    ]);
    expect(week.findIndex((d) => d.isToday)).toBe(index);
    expect(week.filter((d) => d.done).map((d) => d.key)).toEqual([today]);
  });

  it('never shows a future day as done', () => {
    const week = weekOf('2027-01-01', ['2027-01-02']);
    expect(week.some((d) => d.done)).toBe(false);
  });
});

// Before 'storage': its last test leaves the AsyncStorage mock's getItem
// without an implementation, so later tests could not read what was saved.
describe('countToday (Prayer and Read)', () => {
  it('counts the real local date when no preview day is active', async () => {
    const counted = await countToday(null, new Date(2027, 2, 1, 23, 30));
    expect(counted).toBe(true);
    expect(await loadDoneDays()).toEqual(['2027-03-01']);
  });

  it('writes nothing while a development preview day is active', async () => {
    const mark = jest.fn(async () => {});
    expect(await countToday(13, new Date(2027, 2, 1), mark)).toBe(false);
    expect(mark).not.toHaveBeenCalled();
    expect(await countToday(1, new Date(2027, 2, 1))).toBe(false);
    expect(await AsyncStorage.getItem(STREAK_KEY)).toBeNull();
  });

  it('passes the real date, never the preview day, to the store', async () => {
    const mark = jest.fn(async () => {});
    await countToday(null, new Date(2027, 0, 13, 8), mark);
    expect(mark).toHaveBeenCalledWith('2027-01-13');
  });

  it('is safe to call again on the same day', async () => {
    await countToday(null, new Date(2027, 2, 1, 8));
    await countToday(null, new Date(2027, 2, 1, 20));
    expect(await loadDoneDays()).toEqual(['2027-03-01']);
  });
});

describe('storage', () => {
  it('records each day once and keeps only the last 400', async () => {
    await markDayDone('2027-01-01');
    await markDayDone('2027-01-01');
    expect(await loadDoneDays()).toEqual(['2027-01-01']);

    const many = Array.from({ length: 450 }, (_, i) => addDays('2026-01-01', i));
    expect(withDay(many, addDays('2026-01-01', 450))).toHaveLength(MAX_STORED_DAYS);
  });

  it('treats missing or broken storage as no days', async () => {
    expect(await loadDoneDays()).toEqual([]);
    await AsyncStorage.setItem(STREAK_KEY, 'not json');
    expect(await loadDoneDays()).toEqual([]);
    await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(['2027-01-01', 'junk', 5]));
    expect(await loadDoneDays()).toEqual(['2027-01-01']);
  });

  it('carries on when storage throws', async () => {
    const spy = jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await loadDoneDays()).toEqual([]);
    spy.mockRestore();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(markDayDone('2027-01-01')).resolves.toBeUndefined();
  });
});
