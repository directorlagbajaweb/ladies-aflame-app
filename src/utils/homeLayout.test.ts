import { HOME, MIN_LINE_HEIGHT_RATIO, TYPE_ROLES } from '@/constants/theme';
import { cardVerseStyle, infoCardsSideBySide } from '@/utils/homeLayout';

describe('cardVerseStyle', () => {
  const verse = (length: number) => 'x'.repeat(length);

  it('uses the verse role up to 140 characters, then steps down', () => {
    for (const n of [1, 78, 140]) {
      expect(cardVerseStyle(verse(n))).toEqual({
        fontSize: TYPE_ROLES.verse.fontSize,
        lineHeight: TYPE_ROLES.verse.lineHeight,
      });
    }
    expect(cardVerseStyle(verse(141))).toEqual(HOME.cardVerseMedium);
    expect(cardVerseStyle(verse(260))).toEqual(HOME.cardVerseMedium);
    expect(cardVerseStyle(verse(261))).toEqual(HOME.cardVerseLong);
    expect(cardVerseStyle(verse(499))).toEqual(HOME.cardVerseLong);
  });

  it('keeps every size at a line height of at least 1.4 times', () => {
    for (const n of [100, 200, 400]) {
      const s = cardVerseStyle(verse(n));
      expect(s.lineHeight).toBeGreaterThanOrEqual(MIN_LINE_HEIGHT_RATIO * s.fontSize);
    }
  });
});

describe('infoCardsSideBySide', () => {
  it('stacks under 360pt wide or from 1.5x text', () => {
    expect(infoCardsSideBySide(375, 1, 1.5)).toBe(true);
    expect(infoCardsSideBySide(360, 1.49, 1.5)).toBe(true);
    expect(infoCardsSideBySide(359, 1, 1.5)).toBe(false);
    expect(infoCardsSideBySide(440, 1.5, 1.5)).toBe(false);
  });
});
