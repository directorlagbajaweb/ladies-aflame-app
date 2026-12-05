import { readDay } from './readDay';

describe('readDay', () => {
  it('opens a valid earlier day, or today', () => {
    expect(readDay('193', 194, 193)).toBe(193);
    expect(readDay('1', 194, 193)).toBe(1);
    expect(readDay('194', 194, 193)).toBe(194);
  });

  it('shows today with no day given', () => {
    expect(readDay(undefined, 194, 193)).toBe(194);
    expect(readDay('', 194, 193)).toBe(194);
  });

  it('shows today for 0, 366, text, decimals and lists', () => {
    for (const param of ['0', '366', '999', '-3', 'abc', '12abc', '1.5', ' 12', '012', ['193']]) {
      expect(readDay(param, 194, 193)).toBe(194);
    }
  });

  it('never opens tomorrow or any later day, even from a link', () => {
    expect(readDay('195', 194, 193)).toBe(194);
    expect(readDay('365', 194, 193)).toBe(194);
  });

  it("opens yesterday's Day 365 on 1 January after the first year", () => {
    expect(readDay('365', 1, 365)).toBe(365);
    expect(readDay('364', 1, 365)).toBe(1);
  });
});
