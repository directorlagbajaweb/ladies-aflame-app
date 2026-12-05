import {
  formatStoryDate,
  isReleaseDate,
  lagosDateKey,
  localDateKey,
  nextReleaseDate,
  releaseMoment,
} from './schedule';

const utc = (s: string) => Date.parse(s);

describe('schedule', () => {
  it('unlocks at 05:00 Lagos, which is 04:00 UTC', () => {
    expect(releaseMoment('2027-01-04')).toBe(utc('2027-01-04T04:00:00Z'));
  });

  it('spaces launch-day stories a second apart', () => {
    expect(releaseMoment('2027-01-01', 1)).toBe(utc('2027-01-01T04:00:00Z'));
    expect(releaseMoment('2027-01-01', 6)).toBe(utc('2027-01-01T04:00:05Z'));
  });

  it('matches the build script for the test stories', () => {
    // test-sower: released 2026-12-07 at 05:00 Lagos.
    expect(releaseMoment('2026-12-07')).toBe(utc('2026-12-07T04:00:00Z'));
  });

  it('gives the Lagos date, which turns over at 23:00 UTC', () => {
    expect(lagosDateKey(utc('2027-01-03T22:59:59Z'))).toBe('2027-01-03');
    expect(lagosDateKey(utc('2027-01-03T23:00:00Z'))).toBe('2027-01-04');
  });

  it('allows Mondays, Thursdays and Saturdays from launch, and launch day', () => {
    expect(isReleaseDate('2027-01-01')).toBe(true); // Friday, launch
    expect(isReleaseDate('2027-01-02')).toBe(true); // Saturday
    expect(isReleaseDate('2027-01-04')).toBe(true); // Monday
    expect(isReleaseDate('2027-01-05')).toBe(false); // Tuesday
    expect(isReleaseDate('2027-01-07')).toBe(true); // Thursday
    expect(isReleaseDate('2027-01-08')).toBe(false); // Friday
    expect(isReleaseDate('2026-12-07')).toBe(false); // before launch
    expect(isReleaseDate('2027-02-30')).toBe(false);
  });

  it('finds the next release date', () => {
    expect(nextReleaseDate(utc('2026-12-05T12:00:00Z'))).toBe('2027-01-01');
    expect(nextReleaseDate(utc('2027-01-01T03:59:59Z'))).toBe('2027-01-01');
    expect(nextReleaseDate(utc('2027-01-01T04:00:00Z'))).toBe('2027-01-02');
    expect(nextReleaseDate(utc('2027-01-02T05:00:00Z'))).toBe('2027-01-04');
    expect(nextReleaseDate(utc('2027-01-04T10:00:00Z'))).toBe('2027-01-07');
  });

  it('formats a card date, with the year only when it is not this year', () => {
    expect(formatStoryDate('2027-01-04', '2027-03-01')).toBe('Monday 4 January');
    expect(formatStoryDate('2027-01-04', '2028-01-10')).toBe('Monday 4 January 2027');
    // The Lagos date, whatever the phone's zone: no shift to the day before.
    expect(formatStoryDate('2026-12-07', '2026-12-05')).toBe('Monday 7 December');
  });

  it('gives the phone date key', () => {
    const d = new Date(2027, 0, 4, 10, 0);
    expect(localDateKey(d.getTime())).toBe('2027-01-04');
  });
});
