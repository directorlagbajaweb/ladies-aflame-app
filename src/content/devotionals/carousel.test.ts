import { getDevotional } from '@/content/devotionals';

import {
  carouselDays,
  carouselOrder,
  earlierDayLabel,
  earlierDays,
  LOCKED_DAY_LABEL,
  pastCardLabel,
  pastDayNumbers,
  todayCardLabel,
  type LockedDay,
} from './carousel';

// The day logic takes its date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/** The carousel as [past day numbers, today's day, whether tomorrow shows]. */
const shape = (dateKey: string, preview: number | null = null) => {
  const d = carouselDays(dateKey, preview);
  return [d.past.map((p) => p.day), d.today.day, d.tomorrow !== null];
};
/** Days from..to, inclusive. */
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('carouselDays', () => {
  it('shows every past day, today and a locked tomorrow on Day 100', () => {
    // 10 April 2027 is Day 100.
    const d = carouselDays('2027-04-10', null);
    expect(d.past).toHaveLength(99);
    expect(shape('2027-04-10')).toEqual([range(1, 99), 100, true]);
    expect(d.past[0]).toEqual({ kind: 'past', day: 1, dateKey: '2027-01-01', yesterday: false });
    expect(d.past[98]).toEqual({ kind: 'past', day: 99, dateKey: '2027-04-09', yesterday: true });
  });

  it('has no past days on 1 January 2027, the first day, and one on 2 January', () => {
    expect(shape('2027-01-01')).toEqual([[], 1, true]);
    expect(shape('2027-01-02')).toEqual([[1], 2, true]);
  });

  it('shows only today before launch (no past days, and tomorrow would be Day 1 again)', () => {
    expect(shape('2026-12-05')).toEqual([[], 1, false]);
    // The last day before launch: tomorrow is 1 January 2027, Day 1, the same as today.
    expect(shape('2026-12-31')).toEqual([[], 1, false]);
  });

  it('shows Days 1 to 364 and locks tomorrow on 31 December 2027', () => {
    expect(shape('2027-12-31')).toEqual([range(1, 364), 365, true]);
  });

  it('shows only Day 365, across the year boundary, on 1 January 2028', () => {
    expect(shape('2028-01-01')).toEqual([[365], 1, true]);
    expect(carouselDays('2028-01-01', null).past[0]).toEqual({
      kind: 'past',
      day: 365,
      dateKey: '2027-12-31',
      yesterday: true,
    });
    // From 2 January, the past days start again at Day 1 of the new year.
    expect(shape('2028-01-02')).toEqual([[1], 2, true]);
  });

  it('never shows Day 59 twice around 29 February 2028', () => {
    // 28 February: tomorrow (29 February) would repeat Day 59, so it is hidden.
    expect(shape('2028-02-28')).toEqual([range(1, 58), 59, false]);
    // 29 February: 28 February would repeat today's Day 59, so it is left out.
    expect(shape('2028-02-29')).toEqual([range(1, 58), 59, true]);
    // 1 March: Day 59 once, as yesterday (29 February).
    expect(shape('2028-03-01')).toEqual([range(1, 59), 60, true]);
    const last = carouselDays('2028-03-01', null).past.at(-1);
    expect(last).toEqual({ kind: 'past', day: 59, dateKey: '2028-02-29', yesterday: true });
    expect(shape('2028-03-02')).toEqual([range(1, 60), 61, true]);
  });

  it('never repeats a day, in any year', () => {
    for (const key of ['2027-06-30', '2027-12-31', '2028-03-01', '2028-12-31', '2029-12-31']) {
      const { past, today } = carouselDays(key, null);
      const days = [...past.map((p) => p.day), today.day];
      expect(new Set(days).size).toBe(days.length);
    }
  });

  it('marks only the day before today as yesterday', () => {
    const past = carouselDays('2027-04-10', null).past;
    expect(past.filter((p) => p.yesterday).map((p) => p.dateKey)).toEqual(['2027-04-09']);
    // On 29 February 2028 the day before (28 February) is left out, so none is yesterday.
    expect(carouselDays('2028-02-29', null).past.some((p) => p.yesterday)).toBe(false);
  });

  it('moves everything with a preview day', () => {
    expect(shape('2027-12-05', 100)).toEqual([range(1, 99), 100, true]);
    expect(shape('2026-12-05', 59)).toEqual([range(1, 58), 59, true]);
    expect(shape('2028-01-01', 1)).toEqual([[], 1, true]);
    expect(shape('2027-12-05', 365)).toEqual([range(1, 364), 365, true]);
    // As if it were that date in 2027.
    const past = carouselDays('2028-07-01', 100).past;
    expect(past.at(-1)).toEqual({ kind: 'past', day: 99, dateKey: '2027-04-09', yesterday: true });
  });

  it('orders the cards past days, today, tomorrow', () => {
    expect(carouselOrder(carouselDays('2027-01-03', null)).map((d) => d.kind)).toEqual([
      'past',
      'past',
      'today',
      'tomorrow',
    ]);
    expect(carouselOrder(carouselDays('2026-12-05', null)).map((d) => d.kind)).toEqual(['today']);
  });

  it('gives Read the past day numbers', () => {
    expect(pastDayNumbers(carouselDays('2027-01-04', null))).toEqual([1, 2, 3]);
    expect(pastDayNumbers(carouselDays('2028-01-01', null))).toEqual([365]);
  });
});

describe('earlierDays', () => {
  it('lists every past day, newest first', () => {
    const list = earlierDays(carouselDays('2027-04-10', null));
    expect(list.map((d) => d.day)).toEqual(range(1, 99).reverse());
    expect(list[0].dateKey).toBe('2027-04-09');
  });

  it('is empty when there are no past days', () => {
    expect(earlierDays(carouselDays('2027-01-01', null))).toEqual([]);
    expect(earlierDays(carouselDays('2026-12-05', null))).toEqual([]);
  });

  it('does not change the carousel order', () => {
    const days = carouselDays('2027-01-04', null);
    earlierDays(days);
    expect(days.past.map((d) => d.day)).toEqual([1, 2, 3]);
  });
});

describe('the locked tomorrow card', () => {
  it('is built from a value with no day and no content', () => {
    for (const key of ['2027-01-01', '2027-07-13', '2027-12-31', '2028-03-01']) {
      const tomorrow = carouselDays(key, null).tomorrow;
      expect(tomorrow).toEqual({ kind: 'tomorrow' });
    }
    expect(carouselDays('2027-07-13', 194).tomorrow).toEqual({ kind: 'tomorrow' });
    // And the type allows nothing else: a title or a verse can't be passed in.
    // @ts-expect-error LockedDay has no title.
    const withTitle: LockedDay = { kind: 'tomorrow', title: 'x' };
    // @ts-expect-error LockedDay has no day.
    const withDay: LockedDay = { kind: 'tomorrow', day: 2 };
    expect([withTitle, withDay]).toHaveLength(2);
  });

  it('reads a fixed label that names no content', () => {
    expect(LOCKED_DAY_LABEL).toBe("Tomorrow's verse is locked. It unlocks at midnight.");
  });
});

describe('card labels', () => {
  const day = getDevotional(1)!;

  it("reads today's card in full", () => {
    expect(todayCardLabel(day)).toBe(
      `Today's verse, Day 1. ${day.title}. ${day.verse.text} ${day.verse.reference}.`
    );
  });

  it("reads a past day's title and reference", () => {
    expect(pastCardLabel(day, true)).toBe(
      `Yesterday's verse, Day 1. ${day.title}. ${day.verse.reference}.`
    );
    expect(pastCardLabel(day, false)).toBe(
      `Earlier verse, Day 1. ${day.title}. ${day.verse.reference}.`
    );
  });

  it('reads an Earlier days row in full', () => {
    expect(earlierDayLabel(day, 'Friday, 1 January 2027')).toBe(
      `Day 1, ${day.title}, Friday, 1 January 2027`
    );
  });
});
