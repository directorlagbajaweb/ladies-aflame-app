declare const __dirname: string;
const { join } = require('path') as { join(...parts: string[]): string };

import { LARGE_TEXT, SPACE, TYPE_ROLES } from '@/constants/theme';
import { DEVOTIONALS } from '@/content/devotionals';
import { textWidthInEms } from '@/testing/fontWidths';

import { titleSizeAt, titleStyle } from './titleStyle';

// Titles are SemiBold (TYPE_ROLES.h1 and h2 use FACE.heading, weight 600).
const SEMIBOLD = join(
  __dirname,
  '..',
  '..',
  'node_modules/@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf'
);
// The smallest phone the app is laid out for, less the screen's side padding.
const TEXT_WIDTH = 375 - 2 * SPACE.screen;
const SCALES = [0.85, 1, 1.15, 1.3, 1.4, 1.49, 1.5, 1.75, 2, 2.35, 3.12];

describe('screen titles', () => {
  const words = [...new Set(DEVOTIONALS.flatMap((d) => d.title.split(/\s+/)))];
  const widest = words
    .map((word) => ({ word, ems: textWidthInEms(SEMIBOLD, word) }))
    .sort((a, b) => b.ems - a.ems)[0];

  it('knows the widest word in any title', () => {
    expect(widest.word).toBe('Discouragement');
    expect(DEVOTIONALS.find((d) => d.title.includes(widest.word))?.day).toBe(172);
  });

  it('never breaks that word on a 375pt screen, at any text size', () => {
    for (const scale of SCALES) {
      expect(widest.ems * titleSizeAt(scale)).toBeLessThanOrEqual(TEXT_WIDTH);
    }
    // With room to spare for rounding: the cap alone keeps it 3% inside.
    expect(widest.ems * LARGE_TEXT.titleMaxSize).toBeLessThanOrEqual(TEXT_WIDTH * 0.97);
  });

  it('is h1 at normal text and h2 from 1.5x', () => {
    expect(titleStyle(1).style).toBe(TYPE_ROLES.h1);
    expect(titleStyle(1.49).style).toBe(TYPE_ROLES.h1);
    expect(titleStyle(1.5).style).toBe(TYPE_ROLES.h2);
    expect(titleStyle(3.12).style).toBe(TYPE_ROLES.h2);
  });

  it('grows with the text size up to the cap, and never shrinks below its normal size', () => {
    expect(titleSizeAt(1)).toBe(TYPE_ROLES.h1.fontSize);
    expect(titleSizeAt(1.3)).toBeCloseTo(TYPE_ROLES.h1.fontSize * 1.3);
    for (const scale of [1.4, 2, 3.12]) expect(titleSizeAt(scale)).toBe(LARGE_TEXT.titleMaxSize);
    for (const scale of SCALES.filter((s) => s >= 1)) {
      expect(titleSizeAt(scale)).toBeGreaterThanOrEqual(TYPE_ROLES.h1.fontSize);
    }
  });
});
