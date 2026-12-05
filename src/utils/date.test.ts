import { formatDayMonth, formatDuration, formatEntryDate, formatLongDate } from './date';

it('formats entry dates with and without a devotional day', () => {
  const firstOfJanuary = new Date(2027, 0, 1, 9, 30).getTime();

  expect(formatLongDate(firstOfJanuary)).toBe('Friday, 1 January 2027');
  expect(formatEntryDate(firstOfJanuary, 1)).toBe('Friday, 1 January 2027 · Day 1');
  expect(formatEntryDate(firstOfJanuary)).toBe('Friday, 1 January 2027');
});

it('formats audio lengths as m:ss', () => {
  expect(formatDuration(84)).toBe('1:24');
  expect(formatDuration(5)).toBe('0:05');
  expect(formatDuration(600.4)).toBe('10:00');
  expect(formatDuration(-3)).toBe('0:00');
});

it('formats a short date, with the year only when it is not this year', () => {
  const now = new Date(2027, 11, 5, 12).getTime();
  expect(formatDayMonth(new Date(2027, 11, 3, 21, 15).getTime(), now)).toBe('3 December');
  expect(formatDayMonth(new Date(2027, 0, 1, 0, 0).getTime(), now)).toBe('1 January');
  expect(formatDayMonth(new Date(2026, 11, 31, 23, 59).getTime(), now)).toBe('31 December 2026');
});
