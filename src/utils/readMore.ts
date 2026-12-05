/*
 * Read more: long text in a white card shows its first lines, fading out,
 * with a "Read more" button (src/components/ReadMoreText.tsx). The pure
 * decisions live here so they can be tested.
 */

/** How many lines of text the collapsed card shows. */
export const READ_MORE_LINES = 6;

/**
 * Text that fits can still measure a point or two taller than the collapsed
 * height through rounding, so it must exceed it by more than this to collapse.
 */
export const FIT_TOLERANCE = 2;

/**
 * The collapsed height: `lines` lines at this line height, grown with the
 * system text size, so the same number of lines shows at large text.
 */
export function collapsedHeight(lineHeight: number, fontScale: number, lines = READ_MORE_LINES): number {
  return Math.ceil(lineHeight * fontScale * lines);
}

/** Whether text this tall needs the Read more button. */
export function shouldCollapse(fullHeight: number, collapsed: number): boolean {
  return fullHeight > collapsed + FIT_TOLERANCE;
}

/**
 * measuring: the text has not been measured yet (shown collapsed, so long
 * text never flashes open). fits: all of it shows and there is no button.
 */
export type ReadMoreState = 'measuring' | 'fits' | 'collapsed' | 'expanded';

export function readMoreState(fullHeight: number | null, collapsed: number, expanded: boolean): ReadMoreState {
  if (fullHeight === null) return 'measuring';
  if (!shouldCollapse(fullHeight, collapsed)) return 'fits';
  return expanded ? 'expanded' : 'collapsed';
}

/** The text area's height limit in each state; undefined means no limit. */
export function readMoreMaxHeight(
  state: ReadMoreState,
  fullHeight: number | null,
  collapsed: number
): number | undefined {
  switch (state) {
    case 'measuring':
    case 'collapsed':
      return collapsed;
    case 'expanded':
      return fullHeight ?? undefined;
    case 'fits':
      return undefined;
  }
}

/** Whether part of the text is hidden (then screen readers get it all as one label). */
export const isClipped = (state: ReadMoreState) => state === 'measuring' || state === 'collapsed';

export const readMoreLabel = (expanded: boolean) => (expanded ? 'Show less' : 'Read more');
