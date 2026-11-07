import { formatEntryDate, formatLongDate } from './date';

it('formats entry dates with and without a devotional day', () => {
  const firstOfJanuary = new Date(2027, 0, 1, 9, 30).getTime();

  expect(formatLongDate(firstOfJanuary)).toBe('Friday, 1 January 2027');
  expect(formatEntryDate(firstOfJanuary, 1)).toBe('Friday, 1 January 2027 · Day 1');
  expect(formatEntryDate(firstOfJanuary)).toBe('Friday, 1 January 2027');
});
