import { parseVerseRange, verseBlocks, verseCount, type ChapterRef } from './navigation';

// Luke 18 has 43 verses.
const LUKE_18: ChapterRef = { book: 'LUK', chapter: 18 };

describe('parseVerseRange (route verse and end)', () => {
  it('reads verse through end', () => {
    expect(parseVerseRange(LUKE_18, '1', '8')).toEqual({ first: 1, last: 8 });
    expect(parseVerseRange(LUKE_18, '40', '43')).toEqual({ first: 40, last: 43 });
  });

  it('highlights only the verse when there is no end (search)', () => {
    expect(parseVerseRange(LUKE_18, '5', undefined)).toEqual({ first: 5, last: 5 });
  });

  it('ignores an end before the verse, or equal to it', () => {
    expect(parseVerseRange(LUKE_18, '8', '3')).toEqual({ first: 8, last: 8 });
    expect(parseVerseRange(LUKE_18, '8', '8')).toEqual({ first: 8, last: 8 });
  });

  it('ignores an end past the chapter', () => {
    expect(verseCount(LUKE_18)).toBe(43);
    expect(parseVerseRange(LUKE_18, '40', '44')).toEqual({ first: 40, last: 40 });
  });

  it('ignores an end that is not a verse number', () => {
    for (const end of ['', '0', '-3', '8.5', 'abc', '08', ['8']]) {
      expect(parseVerseRange(LUKE_18, '1', end)).toEqual({ first: 1, last: 1 });
    }
  });

  it('has no range without a valid verse, whatever the end', () => {
    expect(parseVerseRange(LUKE_18, undefined, '8')).toBeNull();
    expect(parseVerseRange(LUKE_18, '44', '45')).toBeNull();
    expect(parseVerseRange(LUKE_18, 'x', '8')).toBeNull();
  });
});

describe('verseBlocks (the highlighted block)', () => {
  const shape = (count: number, range: { first: number; last: number } | null) =>
    verseBlocks(count, range).map((b) => [b.verses[0], b.verses[b.verses.length - 1], b.highlighted]);

  it('highlights the range as one block between the other verses', () => {
    expect(shape(43, { first: 1, last: 8 })).toEqual([
      [1, 8, true],
      [9, 43, false],
    ]);
    expect(shape(43, { first: 10, last: 12 })).toEqual([
      [1, 9, false],
      [10, 12, true],
      [13, 43, false],
    ]);
    expect(shape(43, { first: 40, last: 43 })).toEqual([
      [1, 39, false],
      [40, 43, true],
    ]);
  });

  it('highlights a single verse', () => {
    expect(shape(43, { first: 5, last: 5 })).toEqual([
      [1, 4, false],
      [5, 5, true],
      [6, 43, false],
    ]);
  });

  it('keeps every verse once, in order', () => {
    const all = verseBlocks(43, { first: 10, last: 12 }).flatMap((b) => b.verses);
    expect(all).toEqual(Array.from({ length: 43 }, (_, i) => i + 1));
  });

  it('cuts a range that runs past the chapter, and ignores one that starts past it', () => {
    expect(shape(10, { first: 8, last: 15 })).toEqual([
      [1, 7, false],
      [8, 10, true],
    ]);
    expect(shape(10, { first: 11, last: 12 })).toEqual([[1, 10, false]]);
  });

  it('has nothing highlighted without a range', () => {
    expect(shape(43, null)).toEqual([[1, 43, false]]);
    expect(verseBlocks(0, null)).toEqual([]);
  });
});
