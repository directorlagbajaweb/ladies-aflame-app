import {
  chapterLabel,
  chapterTitle,
  isSingleChapter,
  NEW_TESTAMENT,
  nextChapter,
  OLD_TESTAMENT,
  parseChapterRef,
  previousChapter,
} from './navigation';

describe('testaments and counts', () => {
  it('has 39 Old Testament and 27 New Testament books, 1,189 chapters', () => {
    expect(OLD_TESTAMENT).toHaveLength(39);
    expect(NEW_TESTAMENT).toHaveLength(27);
    expect(OLD_TESTAMENT[0].id).toBe('GEN');
    expect(OLD_TESTAMENT[38].id).toBe('MAL');
    expect(NEW_TESTAMENT[0].id).toBe('MAT');
    expect(NEW_TESTAMENT[26].id).toBe('REV');
    const chapters = [...OLD_TESTAMENT, ...NEW_TESTAMENT].reduce((n, b) => n + b.chapters, 0);
    expect(chapters).toBe(1189);
  });

  it('finds exactly the five single-chapter books', () => {
    const single = [...OLD_TESTAMENT, ...NEW_TESTAMENT].filter((b) => isSingleChapter(b.id));
    expect(single.map((b) => b.id)).toEqual(['OBA', 'PHM', '2JN', '3JN', 'JUD']);
    expect(chapterLabel(1)).toBe('1 chapter');
    expect(chapterLabel(50)).toBe('50 chapters');
  });
});

describe('next and previous chapter', () => {
  it('moves within a book', () => {
    expect(nextChapter({ book: 'GEN', chapter: 1 })).toEqual({ book: 'GEN', chapter: 2 });
    expect(previousChapter({ book: 'GEN', chapter: 2 })).toEqual({ book: 'GEN', chapter: 1 });
  });

  it('crosses book boundaries', () => {
    expect(nextChapter({ book: 'GEN', chapter: 50 })).toEqual({ book: 'EXO', chapter: 1 });
    expect(previousChapter({ book: 'EXO', chapter: 1 })).toEqual({ book: 'GEN', chapter: 50 });
    expect(nextChapter({ book: 'MAL', chapter: 4 })).toEqual({ book: 'MAT', chapter: 1 });
    expect(previousChapter({ book: 'MAT', chapter: 1 })).toEqual({ book: 'MAL', chapter: 4 });
  });

  it('passes through single-chapter books', () => {
    expect(nextChapter({ book: 'AMO', chapter: 9 })).toEqual({ book: 'OBA', chapter: 1 });
    expect(nextChapter({ book: 'OBA', chapter: 1 })).toEqual({ book: 'JON', chapter: 1 });
    expect(previousChapter({ book: 'PHM', chapter: 1 })).toEqual({ book: 'TIT', chapter: 3 });
    expect(nextChapter({ book: '3JN', chapter: 1 })).toEqual({ book: 'JUD', chapter: 1 });
    expect(nextChapter({ book: 'JUD', chapter: 1 })).toEqual({ book: 'REV', chapter: 1 });
  });

  it('stops at the ends of the Bible', () => {
    expect(nextChapter({ book: 'REV', chapter: 22 })).toBeNull();
    expect(previousChapter({ book: 'GEN', chapter: 1 })).toBeNull();
  });
});

describe('route validation', () => {
  it('accepts real chapters only', () => {
    expect(parseChapterRef('GEN', '1')).toEqual({ book: 'GEN', chapter: 1 });
    expect(parseChapterRef('PSA', '150')).toEqual({ book: 'PSA', chapter: 150 });
    expect(parseChapterRef('GEN', '51')).toBeNull();
    expect(parseChapterRef('GEN', '0')).toBeNull();
    expect(parseChapterRef('GEN', '01')).toBeNull();
    expect(parseChapterRef('GEN', '1.5')).toBeNull();
    expect(parseChapterRef('XYZ', '1')).toBeNull();
    expect(parseChapterRef('gen', '1')).toBeNull();
    expect(parseChapterRef(undefined, undefined)).toBeNull();
    expect(parseChapterRef(['GEN'], ['1'])).toBeNull();
  });

  it('titles chapters, with Psalm in the singular', () => {
    expect(chapterTitle({ book: 'GEN', chapter: 1 })).toBe('Genesis 1');
    expect(chapterTitle({ book: 'PSA', chapter: 23 })).toBe('Psalm 23');
  });
});
