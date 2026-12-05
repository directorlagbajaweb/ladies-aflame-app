import { tabBarBottomPadding, tabBarContentHeight, tabBarSpace } from '@/components/tabBarLayout';
import { LARGE_TEXT, TAB_BAR, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

describe('docked tab bar layout', () => {
  it('is 57pt of border, icons and labels at normal text, plus the bottom safe area', () => {
    expect(tabBarContentHeight(1)).toBe(57);
    // iPhone with a home indicator (34), and a phone with no bottom inset.
    expect(tabBarSpace(34)).toBe(91);
    expect(tabBarSpace(0)).toBe(57 + TAB_BAR.minBottomPadding);
  });

  it('follows a taller inset (Android three-button navigation)', () => {
    expect(tabBarBottomPadding(48)).toBe(48);
    expect(tabBarSpace(48)).toBe(105);
  });

  it('grows with large text, but only up to the label cap', () => {
    const capped = tabBarContentHeight(LARGE_TEXT.tabLabelMaxScale);
    expect(capped).toBe(
      57 - TYPE_ROLES.tab.lineHeight + Math.ceil(TYPE_ROLES.tab.lineHeight * LARGE_TEXT.tabLabelMaxScale)
    );
    expect(tabBarContentHeight(2)).toBe(capped);
    expect(tabBarContentHeight(3.12)).toBe(capped);
    // Smaller text never shrinks the bar.
    expect(tabBarContentHeight(0.85)).toBe(57);
  });

  it('always leaves room for the whole bar, and every tab is a full tap target', () => {
    for (const inset of [0, 20, 34, 48, 63, 90]) {
      for (const scale of [0.85, 1, 1.3, 2, 3.12]) {
        const bar = tabBarContentHeight(scale) + tabBarBottomPadding(inset);
        expect(tabBarSpace(inset, scale)).toBe(bar);
        expect(tabBarSpace(inset, scale)).toBeGreaterThanOrEqual(inset + TAP_TARGET);
        expect(tabBarContentHeight(scale)).toBeGreaterThanOrEqual(TAP_TARGET);
      }
    }
  });
});
