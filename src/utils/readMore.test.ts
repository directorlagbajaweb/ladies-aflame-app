import {
  collapsedHeight,
  FIT_TOLERANCE,
  isClipped,
  READ_MORE_LINES,
  readMoreLabel,
  readMoreMaxHeight,
  readMoreState,
  shouldCollapse,
} from './readMore';

describe('collapsedHeight', () => {
  it('is six lines of body text at normal size', () => {
    expect(READ_MORE_LINES).toBe(6);
    expect(collapsedHeight(26, 1)).toBe(156);
  });

  it('grows with the text size, so six lines still show', () => {
    expect(collapsedHeight(26, 2)).toBe(312);
    expect(collapsedHeight(26, 3.12)).toBe(Math.ceil(26 * 3.12 * 6));
  });

  it('takes another line count', () => {
    expect(collapsedHeight(20, 1, 3)).toBe(60);
  });
});

describe('shouldCollapse', () => {
  it('does not collapse text that fits, or is within the rounding tolerance', () => {
    expect(shouldCollapse(100, 156)).toBe(false);
    expect(shouldCollapse(156, 156)).toBe(false);
    expect(shouldCollapse(156 + FIT_TOLERANCE, 156)).toBe(false);
  });

  it('collapses text taller than that', () => {
    expect(shouldCollapse(156 + FIT_TOLERANCE + 1, 156)).toBe(true);
    expect(shouldCollapse(900, 156)).toBe(true);
  });
});

describe('readMoreState and readMoreMaxHeight', () => {
  it('is collapsed while measuring, so long text never flashes open', () => {
    expect(readMoreState(null, 156, false)).toBe('measuring');
    expect(readMoreState(null, 156, true)).toBe('measuring');
    expect(readMoreMaxHeight('measuring', null, 156)).toBe(156);
    expect(isClipped('measuring')).toBe(true);
  });

  it('shows short text in full with no limit', () => {
    expect(readMoreState(120, 156, false)).toBe('fits');
    expect(readMoreState(120, 156, true)).toBe('fits');
    expect(readMoreMaxHeight('fits', 120, 156)).toBeUndefined();
    expect(isClipped('fits')).toBe(false);
  });

  it('limits long text to the collapsed height, or its full height when expanded', () => {
    expect(readMoreState(600, 156, false)).toBe('collapsed');
    expect(readMoreMaxHeight('collapsed', 600, 156)).toBe(156);
    expect(isClipped('collapsed')).toBe(true);
    expect(readMoreState(600, 156, true)).toBe('expanded');
    expect(readMoreMaxHeight('expanded', 600, 156)).toBe(600);
    expect(isClipped('expanded')).toBe(false);
  });
});

describe('readMoreLabel', () => {
  it('reads "Read more" when collapsed and "Show less" when expanded', () => {
    expect(readMoreLabel(false)).toBe('Read more');
    expect(readMoreLabel(true)).toBe('Show less');
  });
});
