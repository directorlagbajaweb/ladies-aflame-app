import { HOME, TYPE_ROLES } from '@/constants/theme';

/**
 * The verse's text size on Home's card and on Read, from its length: TYPE_ROLES.verse up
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

/** Whether Home's two info cards sit side by side, or stack. */
export function infoCardsSideBySide(width: number, fontScale: number, stackAt: number): boolean {
  return width >= HOME.infoCardsSideBySideFrom && fontScale < stackAt;
}
