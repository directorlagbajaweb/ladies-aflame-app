import { readDay } from './readDay';

// Day 194, with every past day of the cycle (1 to 193) allowed.
const PAST = Array.from({ length: 193 }, (_, i) => i + 1);

describe('readDay', () => {
  it('opens every past day of the cycle, and today', () => {
    for (const day of PAST) expect(readDay(String(day), 194, PAST)).toBe(day);
    expect(readDay('194', 194, PAST)).toBe(194);
  });

  it('shows today with no day given', () => {
    expect(readDay(undefined, 194, PAST)).toBe(194);
    expect(readDay('', 194, PAST)).toBe(194);
  });

  it('shows today for 0, 366, text, decimals and lists', () => {
    for (const param of ['0', '366', '999', '-3', 'abc', '12abc', '1.5', ' 12', '012', ['193']]) {
      expect(readDay(param, 194, PAST)).toBe(194);
    }
  });

  it('never opens tomorrow or any later day, even from a link', () => {
    expect(readDay('195', 194, PAST)).toBe(194);
    expect(readDay('365', 194, PAST)).toBe(194);
  });

  it('opens only the days the cycle allows', () => {
    // Before launch or on Day 1: no past days.
    expect(readDay('1', 1, [])).toBe(1);
    expect(readDay('2', 1, [])).toBe(1);
    // 1 January after the first year: only yesterday's Day 365.
    expect(readDay('365', 1, [365])).toBe(365);
    expect(readDay('364', 1, [365])).toBe(1);
    // 29 February 2028 (Day 59): Days 1 to 58.
    expect(readDay('58', 59, Array.from({ length: 58 }, (_, i) => i + 1))).toBe(58);
  });
});
