import { GLOW } from '@/constants/theme';
import { curveDepth, curveWedgesPath } from '@/utils/curve';
import { heroHeight } from '@/utils/heroHeight';

describe('curved edge', () => {
  it('dips 14% of the width', () => {
    expect(curveDepth(375)).toBe(53);
    expect(curveDepth(440)).toBe(62);
  });

  it('cuts the two bottom corners, touching the bottom edge in the middle', () => {
    // A quadratic from (0, h-d) to (w, h-d) with its control at (w/2, h+d)
    // passes through (w/2, h): the middle of the bottom edge.
    expect(curveWedgesPath('bottom', 375, 300)).toBe(
      'M0 247 Q187.5 353 375 247 L375 300 L0 300 Z'
    );
  });

  it('mirrors for a curve on top', () => {
    expect(curveWedgesPath('top', 375, 300)).toBe('M0 53 Q187.5 -53 375 53 L375 0 L0 0 Z');
  });
});

describe('hero height', () => {
  it('is 42% of the window height, within its limits', () => {
    expect(heroHeight(844)).toBe(354);
    expect(heroHeight(667)).toBe(GLOW.heroMin);
    expect(heroHeight(956)).toBe(402);
    expect(heroHeight(1366)).toBe(GLOW.heroMax);
  });
});
