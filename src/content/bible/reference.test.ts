import { findBook, formatReference, parseReference } from './reference';

// Verse counts come from the generated index, so a reference is only accepted
// if that chapter and verse exist there.

describe('parseReference', () => {
  it('reads full book names', () => {
    expect(parseReference('John 3:16')).toEqual({ book: 'JHN', chapter: 3, verse: 16 });
    expect(parseReference('Genesis 1')).toEqual({ book: 'GEN', chapter: 1 });
    expect(parseReference('Song of Solomon 2:1')).toEqual({ book: 'SNG', chapter: 2, verse: 1 });
    expect(parseReference('  revelation   22:21 ')).toEqual({ book: 'REV', chapter: 22, verse: 21 });
  });

  it('reads common abbreviations', () => {
    expect(parseReference('Gen 1:1')).toEqual({ book: 'GEN', chapter: 1, verse: 1 });
    expect(parseReference('Deut. 6:4')).toEqual({ book: 'DEU', chapter: 6, verse: 4 });
    expect(parseReference('Jn 3:16')).toEqual({ book: 'JHN', chapter: 3, verse: 16 });
    expect(parseReference('Mt 5')).toEqual({ book: 'MAT', chapter: 5 });
    expect(parseReference('Rev 1')).toEqual({ book: 'REV', chapter: 1 });
    expect(parseReference('Phil 4:13')).toEqual({ book: 'PHP', chapter: 4, verse: 13 });
  });

  it('reads numbered books', () => {
    expect(parseReference('1 Cor 13')).toEqual({ book: '1CO', chapter: 13 });
    expect(parseReference('2 Tim 3:16')).toEqual({ book: '2TI', chapter: 3, verse: 16 });
    expect(parseReference('1 John 4:8')).toEqual({ book: '1JN', chapter: 4, verse: 8 });
    expect(parseReference('1cor13')).toEqual({ book: '1CO', chapter: 13 });
  });

  it('reads Psalm, Psalms and Ps', () => {
    const psalm23 = { book: 'PSA', chapter: 23 };
    expect(parseReference('Psalm 23')).toEqual(psalm23);
    expect(parseReference('Psalms 23')).toEqual(psalm23);
    expect(parseReference('Ps 23')).toEqual(psalm23);
    expect(parseReference('ps 23:1')).toEqual({ ...psalm23, verse: 1 });
  });

  it('reads references without spaces', () => {
    expect(parseReference('john3:16')).toEqual({ book: 'JHN', chapter: 3, verse: 16 });
    expect(parseReference('ps23')).toEqual({ book: 'PSA', chapter: 23 });
  });

  it('reads a verse range and opens at its first verse', () => {
    expect(parseReference('John 3:16-18')).toEqual({ book: 'JHN', chapter: 3, verse: 16, endVerse: 18 });
    expect(parseReference('John 3:16 - 18')).toEqual({ book: 'JHN', chapter: 3, verse: 16, endVerse: 18 });
    // A range past the end of the chapter (John 3 has 36 verses) isn't a reference.
    expect(parseReference('John 3:16-37')).toBeNull();
    expect(parseReference('John 3:18-16')).toBeNull();
  });

  it('reads a verse in a one-chapter book', () => {
    expect(parseReference('Jude 5')).toEqual({ book: 'JUD', chapter: 1, verse: 5 });
    expect(parseReference('Jude 1:25')).toEqual({ book: 'JUD', chapter: 1, verse: 25 });
    expect(parseReference('Jude 26')).toBeNull();
  });

  it('rejects a missing chapter', () => {
    expect(parseReference('John')).toBeNull();
    expect(parseReference('John 22')).toBeNull();
    expect(parseReference('Psalm 151')).toBeNull();
    expect(parseReference('1 Cor 17')).toBeNull();
  });

  it('rejects a verse that does not exist', () => {
    expect(parseReference('John 3:37')).toBeNull();
    expect(parseReference('Psalm 23:7')).toBeNull();
    expect(parseReference('John 3:0')).toBeNull();
  });

  it('does not guess an ambiguous abbreviation', () => {
    expect(findBook('Jo')).toBeNull(); // Job, Joel, John, Jonah, Joshua
    expect(findBook('Jud')).toBeNull(); // Judges, Jude
    expect(findBook('Ma')).toBeNull(); // Malachi, Matthew, Mark
    expect(findBook('Ph')).toBeNull(); // Philippians, Philemon
    expect(parseReference('Jo 3:16')).toBeNull();
  });

  it('treats ordinary words as words', () => {
    expect(parseReference('hope')).toBeNull();
    expect(parseReference('love 1')).toBeNull();
    expect(parseReference('3:16')).toBeNull();
    expect(parseReference('J 3')).toBeNull();
  });
});

describe('formatReference', () => {
  it('writes the reference as it is shown', () => {
    expect(formatReference({ book: 'JHN', chapter: 3, verse: 16 })).toBe('John 3:16');
    expect(formatReference({ book: 'JHN', chapter: 3, verse: 16, endVerse: 18 })).toBe('John 3:16-18');
    expect(formatReference({ book: 'PSA', chapter: 23 })).toBe('Psalm 23');
    expect(formatReference({ book: '1CO', chapter: 13, verse: 4 })).toBe('1 Corinthians 13:4');
  });
});
