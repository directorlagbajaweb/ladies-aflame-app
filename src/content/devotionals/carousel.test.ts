import { getDevotional } from '@/content/devotionals';

import {
  carouselDays,
  carouselOrder,
  LOCKED_DAY_LABEL,
  todayCardLabel,
  yesterdayCardLabel,
  type LockedDay,
} from './carousel';

// The day logic takes its date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/** The carousel as [yesterday's day or null, today's day, whether tomorrow shows]. */
const shape = (dateKey: string, preview: number | null = null) => {
  const d = carouselDays(dateKey, preview);
  return [d.yesterday?.day ?? null, d.today.day, d.tomorrow !== null];
};

describe('carouselDays', () => {
  it('shows yesterday, today and a locked tomorrow on a normal day', () => {
    expect(shape('2027-12-05')).toEqual([338, 339, true]);
    expect(shape('2027-07-13')).toEqual([193, 194, true]);
  });

  it('has no yesterday on 1 January 2027, the first day', () => {
    expect(shape('2027-01-01')).toEqual([null, 1, true]);
    expect(shape('2027-01-02')).toEqual([1, 2, true]);
  });

  it('shows only today before launch (no yesterday, and tomorrow would be Day 1 again)', () => {
    expect(shape('2026-12-05')).toEqual([null, 1, false]);
    // The last day before launch: tomorrow is 1 January 2027, Day 1, the same as today.
    expect(shape('2026-12-31')).toEqual([null, 1, false]);
  });

  it('locks tomorrow on 31 December 2027 (it will be Day 1 of the next cycle)', () => {
    expect(shape('2027-12-31')).toEqual([364, 365, true]);
  });

  it('shows Day 365 as yesterday on 1 January 2028', () => {
    expect(shape('2028-01-01')).toEqual([365, 1, true]);
  });

  it('never shows Day 59 twice around 29 February 2028', () => {
    // 28 February: tomorrow (29 February) would repeat Day 59, so it is hidden.
    expect(shape('2028-02-28')).toEqual([58, 59, false]);
    // 29 February: yesterday (28 February) would repeat Day 59, so it is hidden.
    expect(shape('2028-02-29')).toEqual([null, 59, true]);
    // 1 March: yesterday is 29 February, Day 59.
    expect(shape('2028-03-01')).toEqual([59, 60, true]);
  });

  it('moves the neighbours with a preview day', () => {
    expect(shape('2027-12-05', 194)).toEqual([193, 194, true]);
    expect(shape('2026-12-05', 59)).toEqual([58, 59, true]);
    expect(shape('2027-12-05', 1)).toEqual([null, 1, true]);
    expect(shape('2027-12-05', 365)).toEqual([364, 365, true]);
  });

  it('orders the cards yesterday, today, tomorrow', () => {
    expect(carouselOrder(carouselDays('2027-12-05', null)).map((d) => d.kind)).toEqual([
      'yesterday',
      'today',
      'tomorrow',
    ]);
    expect(carouselOrder(carouselDays('2026-12-05', null)).map((d) => d.kind)).toEqual(['today']);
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

  it("reads yesterday's title and reference", () => {
    expect(yesterdayCardLabel(day)).toBe(
      `Yesterday's verse, Day 1. ${day.title}. ${day.verse.reference}.`
    );
  });
});
