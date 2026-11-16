// Where the floating tab bar sits, and how much room tab screens leave for it.
// Pure, so it can be tested without rendering the bar.

// From the design: a 72px pill, 24px from the screen sides and 36px from the
// bottom edge.
export const BAR_HEIGHT = 72;
export const BAR_SIDE_INSET = 24;
export const BAR_BOTTOM_OFFSET = 36;

/**
 * Distance from the screen's bottom edge to the bottom of the bar. The design's
 * 36px already clears the iPhone home indicator; a taller bottom inset (an
 * Android three-button navigation bar, for example) pushes the bar up.
 */
export function tabBarBottom(bottomInset: number): number {
  return Math.max(BAR_BOTTOM_OFFSET, bottomInset);
}

/** Distance from the screen's bottom edge to the top of the bar. */
export function tabBarSpace(bottomInset: number): number {
  return BAR_HEIGHT + tabBarBottom(bottomInset);
}
