import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_REMINDER,
  formatTime,
  HOURS_12,
  loadReminder,
  MINUTES,
  parseReminder,
  REMINDER_KEY,
  saveReminder,
  to12Hour,
  to24Hour,
} from './reminder';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(() => AsyncStorage.clear());

describe('formatTime', () => {
  it.each([
    [6, 0, '6:00 AM'],
    [12, 5, '12:05 PM'],
    [0, 0, '12:00 AM'],
    [23, 55, '11:55 PM'],
    [13, 30, '1:30 PM'],
  ])('formats %i:%i as %s', (hour, minute, text) => {
    expect(formatTime(hour, minute)).toBe(text);
  });
});

describe('12-hour and 24-hour form', () => {
  it('converts 24-hour to 12-hour', () => {
    expect(to12Hour(0)).toEqual({ hour12: 12, period: 'AM' });
    expect(to12Hour(6)).toEqual({ hour12: 6, period: 'AM' });
    expect(to12Hour(11)).toEqual({ hour12: 11, period: 'AM' });
    expect(to12Hour(12)).toEqual({ hour12: 12, period: 'PM' });
    expect(to12Hour(23)).toEqual({ hour12: 11, period: 'PM' });
  });

  it('converts 12-hour to 24-hour', () => {
    expect(to24Hour(12, 'AM')).toBe(0);
    expect(to24Hour(6, 'AM')).toBe(6);
    expect(to24Hour(12, 'PM')).toBe(12);
    expect(to24Hour(1, 'PM')).toBe(13);
    expect(to24Hour(11, 'PM')).toBe(23);
  });

  it('round-trips every hour of the day', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const { hour12, period } = to12Hour(hour);
      expect(to24Hour(hour12, period)).toBe(hour);
    }
  });

  it('offers hours 1 to 12 and minutes in 5-minute steps', () => {
    expect(HOURS_12).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(MINUTES).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });
});

describe('parseReminder', () => {
  it('defaults to off at 6:00 AM', () => {
    expect(DEFAULT_REMINDER).toEqual({ enabled: false, hour: 6, minute: 0 });
    expect(parseReminder(undefined)).toEqual(DEFAULT_REMINDER);
    expect(parseReminder(null)).toEqual(DEFAULT_REMINDER);
  });

  it('keeps valid settings', () => {
    expect(parseReminder({ enabled: true, hour: 23, minute: 59 })).toEqual({
      enabled: true,
      hour: 23,
      minute: 59,
    });
  });

  it.each([
    ['a string', 'on'],
    ['an array', [true, 6, 0]],
    ['enabled as a string', { enabled: 'true', hour: 6, minute: 0 }],
    ['hour as a string', { enabled: true, hour: '6', minute: 0 }],
    ['minute missing', { enabled: true, hour: 6 }],
    ['hour above 23', { enabled: true, hour: 24, minute: 0 }],
    ['minute above 59', { enabled: true, hour: 6, minute: 60 }],
    ['a negative hour', { enabled: true, hour: -1, minute: 0 }],
    ['a fractional minute', { enabled: true, hour: 6, minute: 2.5 }],
  ])('rejects %s', (_, value) => {
    expect(parseReminder(value)).toEqual(DEFAULT_REMINDER);
  });
});

describe('storage', () => {
  it('saves and loads the settings', async () => {
    await saveReminder({ enabled: true, hour: 21, minute: 15 });
    expect(JSON.parse((await AsyncStorage.getItem(REMINDER_KEY)) ?? '')).toEqual({
      enabled: true,
      hour: 21,
      minute: 15,
    });
    expect(await loadReminder()).toEqual({ enabled: true, hour: 21, minute: 15 });
  });

  it('uses the defaults when the stored value is missing or corrupt', async () => {
    expect(await loadReminder()).toEqual(DEFAULT_REMINDER);
    await AsyncStorage.setItem(REMINDER_KEY, 'not json');
    expect(await loadReminder()).toEqual(DEFAULT_REMINDER);
    await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify({ enabled: 1, hour: 99, minute: 0 }));
    expect(await loadReminder()).toEqual(DEFAULT_REMINDER);
  });

  it('carries on when storage throws', async () => {
    // The storage mock's functions are already jest mocks, so a one-off
    // rejection is enough; restoring would wipe their implementation.
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await loadReminder()).toEqual(DEFAULT_REMINDER);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(saveReminder({ enabled: true, hour: 6, minute: 0 })).resolves.toBeUndefined();
    // The next write still goes through.
    await saveReminder({ enabled: true, hour: 7, minute: 0 });
    expect(await loadReminder()).toEqual({ enabled: true, hour: 7, minute: 0 });
  });
});
