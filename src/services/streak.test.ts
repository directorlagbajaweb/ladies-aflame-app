import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  addDays,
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

  it('puts a Sunday at the end of its week', () => {
    const week = weekOf('2027-01-03', []);
    expect(week[6]).toMatchObject({ key: '2027-01-03', isToday: true, done: false });
  });

  it('never shows a future day as done', () => {
    const week = weekOf('2027-01-01', ['2027-01-02']);
    expect(week.some((d) => d.done)).toBe(false);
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
