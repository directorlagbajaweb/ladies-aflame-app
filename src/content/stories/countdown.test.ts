import { countdownLabel } from './countdown';

const utc = (s: string) => Date.parse(s);
const zone = (minutes: number) => () => minutes;
const LAGOS = zone(60);
const NEW_YORK = zone(-300);
const LOS_ANGELES = zone(-480);
const SYDNEY = zone(660);
// Monday 4 January 2027, 05:00 Lagos.
const RELEASE = utc('2027-01-04T04:00:00Z');

describe('countdownLabel', () => {
  it('counts calendar days, not 24-hour blocks', () => {
    // Lagos, Friday 1 January 23:30: Monday is 3 calendar days away.
    expect(countdownLabel(utc('2027-01-01T22:30:00Z'), RELEASE, LAGOS)).toBe('Unlocks in 3 days');
    // Lagos, Saturday 2 January 00:30: 2 days.
    expect(countdownLabel(utc('2027-01-01T23:30:00Z'), RELEASE, LAGOS)).toBe('Unlocks in 2 days');
  });

  it('says tomorrow on the day before', () => {
    expect(countdownLabel(utc('2027-01-03T12:00:00Z'), RELEASE, LAGOS)).toBe('Unlocks tomorrow');
    expect(countdownLabel(utc('2027-01-03T22:30:00Z'), RELEASE, LAGOS)).toBe('Unlocks tomorrow');
  });

  it('says this morning in Lagos after midnight', () => {
    expect(countdownLabel(utc('2027-01-04T00:30:00Z'), RELEASE, LAGOS)).toBe('Unlocks this morning');
  });

  it('says tonight in the Americas, where 05:00 Lagos is the evening before', () => {
    // New York: 23:00 on Sunday 3 January.
    expect(countdownLabel(utc('2027-01-03T15:00:00Z'), RELEASE, NEW_YORK)).toBe('Unlocks tonight');
    // Los Angeles: 20:00 on Sunday.
    expect(countdownLabel(utc('2027-01-03T15:00:00Z'), RELEASE, LOS_ANGELES)).toBe('Unlocks tonight');
    // And tomorrow the day before that.
    expect(countdownLabel(utc('2027-01-02T15:00:00Z'), RELEASE, NEW_YORK)).toBe('Unlocks tomorrow');
  });

  it('says this afternoon where 05:00 Lagos falls after noon', () => {
    // Sydney: 15:00 on Monday.
    expect(countdownLabel(utc('2027-01-03T20:00:00Z'), RELEASE, SYDNEY)).toBe('Unlocks this afternoon');
  });

  it('says soon in the last hour', () => {
    expect(countdownLabel(RELEASE - 59 * 60_000, RELEASE, LAGOS)).toBe('Unlocks soon');
    expect(countdownLabel(RELEASE - 1000, RELEASE, NEW_YORK)).toBe('Unlocks soon');
  });

  it('says unlocking once the time has passed', () => {
    expect(countdownLabel(RELEASE, RELEASE, LAGOS)).toBe('Unlocking…');
    expect(countdownLabel(RELEASE + 60_000, RELEASE, LAGOS)).toBe('Unlocking…');
  });

  it('uses the phone zone by default', () => {
    expect(countdownLabel(RELEASE - 10 * 86_400_000, RELEASE)).toMatch(/^Unlocks in (9|10|11) days$/);
  });
});
