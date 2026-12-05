import { BOOK_GRID, bookCardWidth, bookGridColumns, bookNameMaxScale } from './bookGrid';
import { NEW_TESTAMENT, OLD_TESTAMENT } from './navigation';

const at = (width: number, fontScale: number) =>
  bookGridColumns({ width, fontScale, screenPadding: 20, gap: 10, cardPadding: 12 });

describe('bookGridColumns', () => {
  it('uses two columns at normal text on 375 and 440 wide phones', () => {
    expect(at(375, 1)).toBe(2);
    expect(at(440, 1)).toBe(2);
  });

  it('uses one column from 1.5x text', () => {
    expect(at(440, 1.5)).toBe(1);
    expect(at(1024, 1.5)).toBe(1);
    expect(at(440, 3.12)).toBe(1);
  });

  it('uses one column under 360 wide', () => {
    expect(at(359, 1)).toBe(1);
    expect(at(320, 0.85)).toBe(1);
  });

  it('uses one column below 1.5x where "Thessalonians" would not fit a card', () => {
    expect(at(375, 1.3)).toBe(1);
    expect(at(440, 1.4)).toBe(1);
    expect(at(440, 1.3)).toBe(2);
    expect(at(440, 1.2)).toBe(2);
  });

  it('never gives a card less room than the longest word at its text size', () => {
    for (const width of [360, 375, 390, 414, 440, 768])
      for (const fontScale of [0.85, 1, 1.1, 1.2, 1.3, 1.4])
        if (at(width, fontScale) === 2) {
          const text = bookCardWidth(width, 2, 20, 10) - 24;
          expect(text).toBeGreaterThanOrEqual(BOOK_GRID.longestWordWidth * fontScale);
        }
  });
});

describe('bookCardWidth', () => {
  it('fills the row in one column and splits it, less the gap, in two', () => {
    expect(bookCardWidth(375, 1, 20, 10)).toBe(335);
    expect(bookCardWidth(375, 2, 20, 10)).toBe(162.5);
  });
});

describe('the longest book word', () => {
  it('is "Thessalonians", the word longestWordWidth was measured for', () => {
    const words = [...OLD_TESTAMENT, ...NEW_TESTAMENT].flatMap((b) => b.name.split(' '));
    const longest = Math.max(...words.map((w) => w.length));
    expect(longest).toBe('Thessalonians'.length);
    expect(words.filter((w) => w.length === longest)).toEqual(
      expect.arrayContaining(['Thessalonians'])
    );
  });
});

describe('bookNameMaxScale', () => {
  it('lets the longest word grow only as far as it fits the card', () => {
    // One column on a 375 wide phone: 335 less 24 of padding.
    const cap = bookNameMaxScale(311);
    expect(cap).toBeGreaterThan(2);
    expect(BOOK_GRID.longestWordWidth * BOOK_GRID.safety * cap).toBeLessThanOrEqual(311);
  });

  it('is at least 1', () => {
    expect(bookNameMaxScale(50)).toBe(1);
  });

  it('never caps below the scale that chose two columns', () => {
    for (const width of [360, 375, 414, 440])
      for (const fontScale of [1, 1.1, 1.2, 1.3, 1.4])
        if (at(width, fontScale) === 2)
          expect(bookNameMaxScale(bookCardWidth(width, 2, 20, 10) - 24)).toBeGreaterThanOrEqual(fontScale);
  });
});
