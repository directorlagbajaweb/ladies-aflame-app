import type { TextStyle } from 'react-native';

import { LARGE_TEXT, TYPE_ROLES } from '@/constants/theme';

/**
 * A screen title (Read, Prayer): h1 at normal text, h2 from
 * LARGE_TEXT.stackButtonsAt. Either way it grows only up to
 * LARGE_TEXT.titleMaxSize points (through maxFontSizeMultiplier), so no word
 * of any day's title is ever broken in the middle. Body text keeps scaling.
 */
export function titleStyle(fontScale: number): {
  style: TextStyle;
  maxFontSizeMultiplier: number;
} {
  const role = fontScale >= LARGE_TEXT.stackButtonsAt ? TYPE_ROLES.h2 : TYPE_ROLES.h1;
  return { style: role, maxFontSizeMultiplier: LARGE_TEXT.titleMaxSize / role.fontSize };
}

/** The size a title is drawn at, in points, for a system text scale. */
export function titleSizeAt(fontScale: number): number {
  const { style, maxFontSizeMultiplier } = titleStyle(fontScale);
  return style.fontSize! * Math.min(Math.max(fontScale, 0), maxFontSizeMultiplier);
}
