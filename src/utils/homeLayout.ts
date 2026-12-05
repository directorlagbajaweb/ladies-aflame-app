import { HOME, TYPE, TYPE_ROLES } from '@/constants/theme';

/**
 * The verse's text size on Home's card, from its length: TYPE_ROLES.verse up
 * to HOME.verseShortMax characters, then HOME.cardVerseMedium, then
 * HOME.cardVerseLong. The system text size setting applies on top.
 */
export function cardVerseStyle(text: string): { fontSize: number; lineHeight: number } {
  const length = text.length;
  if (length <= HOME.verseShortMax) {
    return { fontSize: TYPE_ROLES.verse.fontSize, lineHeight: TYPE_ROLES.verse.lineHeight };
  }
  return length <= HOME.verseMediumMax ? { ...HOME.cardVerseMedium } : { ...HOME.cardVerseLong };
}

/**
 * The verse's text size on Read, from its length. Short verses use the headline size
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

/** Whether Home's two info cards sit side by side, or stack. */
export function infoCardsSideBySide(width: number, fontScale: number, stackAt: number): boolean {
  return width >= HOME.infoCardsSideBySideFrom && fontScale < stackAt;
}
