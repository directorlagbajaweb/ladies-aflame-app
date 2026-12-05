// Where the docked tab bar sits, and how much room tab screens leave for it.
// Pure, so it can be tested without rendering the bar.

import { LARGE_TEXT, TAB_BAR, TYPE_ROLES } from '@/constants/theme';

/**
 * Height of the bar's top border, icons and labels. The label grows with the system text
 * size up to LARGE_TEXT.tabLabelMaxScale; smaller text keeps the full height.
 */
export function tabBarContentHeight(fontScale: number): number {
  const scale = Math.min(Math.max(fontScale, 1), LARGE_TEXT.tabLabelMaxScale);
  return (
    TAB_BAR.borderTopWidth +
    TAB_BAR.paddingTop +
    TAB_BAR.iconSize +
    TAB_BAR.labelGap +
    Math.ceil(TYPE_ROLES.tab.lineHeight * scale) +
    TAB_BAR.paddingBottom
  );
}

/** Space below the labels: the bottom safe area, or a small minimum without one. */
export function tabBarBottomPadding(bottomInset: number): number {
  return Math.max(bottomInset, TAB_BAR.minBottomPadding);
}

/**
 * The bar's full height, from the screen's bottom edge to its top. Tab screens
 * add their bottom gap to this, so their last item always clears the bar.
 */
export function tabBarSpace(bottomInset: number, fontScale = 1): number {
  return tabBarContentHeight(fontScale) + tabBarBottomPadding(bottomInset);
}
