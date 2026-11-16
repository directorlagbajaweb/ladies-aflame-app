import { BAR_BOTTOM_OFFSET, BAR_HEIGHT, tabBarBottom, tabBarSpace } from '@/components/tabBarLayout';

describe('tab bar layout', () => {
  it('keeps the design offset when the bottom inset is smaller (iPhone home indicator)', () => {
    expect(tabBarBottom(34)).toBe(BAR_BOTTOM_OFFSET);
    expect(tabBarSpace(34)).toBe(BAR_HEIGHT + BAR_BOTTOM_OFFSET);
    expect(tabBarSpace(0)).toBe(108);
  });

  it('moves up with a taller inset (Android three-button navigation)', () => {
    expect(tabBarBottom(48)).toBe(48);
    expect(tabBarSpace(48)).toBe(120);
  });

  it('content padding always reaches the top of the bar', () => {
    for (const inset of [0, 20, 34, 36, 48, 63, 90]) {
      const barTop = tabBarBottom(inset) + BAR_HEIGHT;
      expect(tabBarSpace(inset)).toBeGreaterThanOrEqual(barTop);
    }
  });
});
