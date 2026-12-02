import { HOME, TYPE } from '@/constants/theme';

/**
 * Height of the photo band at the top of the Home card: a share of the
 * window height, kept within HOME.photoBandMin and HOME.photoBandMax.
 */
export function homePhotoBandHeight(windowHeight: number): number {
  const height = Math.round(windowHeight * HOME.photoBandShare);
  return Math.min(HOME.photoBandMax, Math.max(HOME.photoBandMin, height));
}

/**
 * The verse's text size, from its length. Short verses use the headline size
 * (TYPE.verse); longer ones step down, never below HOME.verseMinFontSize.
 * Line height and letter spacing scale with the size. The system text size
 * setting applies on top, as for all text.
 */
export function homeVerseStyle(text: string): {
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
} {
  const length = text.length;
  const scale =
    length <= HOME.verseShortMax
      ? 1
      : length <= HOME.verseMediumMax
        ? HOME.verseMediumScale
        : HOME.verseLongScale;
  const fontSize = Math.max(HOME.verseMinFontSize, Math.round(TYPE.verse.fontSize * scale));
  const ratio = fontSize / TYPE.verse.fontSize;
  return {
    fontSize,
    lineHeight: Math.round(TYPE.verse.lineHeight * ratio),
    letterSpacing: Math.round(TYPE.verse.letterSpacing * ratio * 100) / 100,
  };
}
