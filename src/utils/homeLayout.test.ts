import { HOME, MIN_LINE_HEIGHT_RATIO, TYPE } from '@/constants/theme';
import { homePhotoBandHeight, homeVerseStyle } from '@/utils/homeLayout';

describe('homePhotoBandHeight', () => {
  it('is 30% of the window height', () => {
    expect(homePhotoBandHeight(844)).toBe(253);
    expect(homePhotoBandHeight(956)).toBe(287);
  });

  it('stays between 200 and 320px', () => {
    expect(homePhotoBandHeight(568)).toBe(HOME.photoBandMin);
    expect(homePhotoBandHeight(667)).toBe(HOME.photoBandMin);
    expect(homePhotoBandHeight(1366)).toBe(HOME.photoBandMax);
  });
});

describe('homeVerseStyle', () => {
  const verse = (length: number) => 'x'.repeat(length);

  it('uses the headline size up to 140 characters', () => {
    for (const n of [1, 78, 140]) {
      expect(homeVerseStyle(verse(n))).toEqual({
        fontSize: TYPE.verse.fontSize,
        lineHeight: TYPE.verse.lineHeight,
        letterSpacing: TYPE.verse.letterSpacing,
      });
    }
  });

  it('steps down for longer verses, never below 20px', () => {
    const medium = homeVerseStyle(verse(141));
    const long = homeVerseStyle(verse(261));
    expect(medium.fontSize).toBeLessThan(TYPE.verse.fontSize);
    expect(long.fontSize).toBeLessThanOrEqual(medium.fontSize);
    expect(homeVerseStyle(verse(260))).toEqual(medium);
    expect(homeVerseStyle(verse(499))).toEqual(long);
    for (const s of [medium, long]) {
      expect(s.fontSize).toBeGreaterThanOrEqual(HOME.verseMinFontSize);
      // Line height keeps the headline's proportion.
      expect(s.lineHeight / s.fontSize).toBeCloseTo(TYPE.verse.lineHeight / TYPE.verse.fontSize, 1);
      // And never drops below the theme's minimum (Poppins clips when tight).
      expect(s.lineHeight).toBeGreaterThanOrEqual(MIN_LINE_HEIGHT_RATIO * s.fontSize);
    }
  });
});
