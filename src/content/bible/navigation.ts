import { BIBLE_INDEX, type BookId } from './bible';

/*
 * Pure navigation logic for the Bible screens: testaments, chapter counts,
 * previous/next chapter across books, and validation of route parameters.
 * Uses only the small generated index, never the book text.
 */

export type ChapterRef = { book: BookId; chapter: number };

export type BookSummary = { id: BookId; name: string; chapters: number };

const BOOKS: BookSummary[] = BIBLE_INDEX.books.map((b) => ({
  id: b.id,
  name: b.name,
  chapters: b.verses.length,
}));

const POSITION = new Map(BOOKS.map((b, i) => [b.id, i]));

// The New Testament starts with Matthew.
const NT_START = POSITION.get('MAT')!;

export const OLD_TESTAMENT = BOOKS.slice(0, NT_START);
export const NEW_TESTAMENT = BOOKS.slice(NT_START);

export function getBook(id: BookId): BookSummary {
  return BOOKS[POSITION.get(id)!];
}

export const isSingleChapter = (id: BookId) => getBook(id).chapters === 1;

export const chapterLabel = (n: number) => (n === 1 ? '1 chapter' : `${n} chapters`);

/** "Genesis 1"; the Psalms read as "Psalm 23". */
export function chapterTitle({ book, chapter }: ChapterRef): string {
  const name = book === 'PSA' ? 'Psalm' : getBook(book).name;
  return `${name} ${chapter}`;
}

export function nextChapter({ book, chapter }: ChapterRef): ChapterRef | null {
  const i = POSITION.get(book)!;
  if (chapter < BOOKS[i].chapters) return { book, chapter: chapter + 1 };
  const next = BOOKS[i + 1];
  return next ? { book: next.id, chapter: 1 } : null;
}

export function previousChapter({ book, chapter }: ChapterRef): ChapterRef | null {
  const i = POSITION.get(book)!;
  if (chapter > 1) return { book, chapter: chapter - 1 };
  const previous = BOOKS[i - 1];
  return previous ? { book: previous.id, chapter: previous.chapters } : null;
}

/** A book id from a route, or null if it isn't one of the 66 books. */
export function parseBook(param: unknown): BookId | null {
  return typeof param === 'string' && POSITION.has(param as BookId) ? (param as BookId) : null;
}

/** A chapter from route parameters, or null if the book or chapter doesn't exist. */
export function parseChapterRef(bookParam: unknown, chapterParam: unknown): ChapterRef | null {
  const book = parseBook(bookParam);
  if (!book || typeof chapterParam !== 'string' || !/^[1-9]\d{0,2}$/.test(chapterParam)) return null;
  const chapter = Number(chapterParam);
  return chapter <= getBook(book).chapters ? { book, chapter } : null;
}

/** A verse number from the route, or null if absent or not in this chapter. */
export function parseVerse(ref: ChapterRef, verseParam: unknown): number | null {
  if (typeof verseParam !== 'string' || !/^[1-9]\d{0,2}$/.test(verseParam)) return null;
  const verse = Number(verseParam);
  const count = BIBLE_INDEX.books.find((b) => b.id === ref.book)?.verses[ref.chapter - 1] ?? 0;
  return verse <= count ? verse : null;
}
