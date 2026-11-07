import { BIBLE_INDEX, type BookId } from './bible';
import { chapterTitle } from './navigation';

/*
 * Reads a Bible reference typed into search: "John 3:16", "1 Cor 13",
 * "Ps 23", "john3:16", "John 3:16-18". Pure; checked against the index only.
 *
 * A book matches by its full name, by the start of its name ("Gen", "Deut",
 * "Psalm"), or by one of the common abbreviations listed below. When the
 * letters could mean more than one book ("Jo", "Jud", "Ph"), nothing is
 * guessed and the text is treated as a word search instead.
 */

export type VerseRef = {
  book: BookId;
  chapter: number;
  /** First verse; absent for a whole chapter ("Psalm 23"). */
  verse?: number;
  /** Last verse of a range ("John 3:16-18"). */
  endVerse?: number;
};

// Common abbreviations that aren't simply the start of the book's name.
// Written without spaces or dots, lower case, numbered books with their digit.
const ABBREVIATIONS: Record<string, BookId> = {
  gn: 'GEN',
  exod: 'EXO',
  lv: 'LEV',
  nm: 'NUM',
  nb: 'NUM',
  dt: 'DEU',
  jsh: 'JOS',
  jdg: 'JDG',
  jdgs: 'JDG',
  jgs: 'JDG',
  rth: 'RUT',
  rt: 'RUT',
  '1sm': '1SA',
  '2sm': '2SA',
  '1kgs': '1KI',
  '2kgs': '2KI',
  '1chr': '1CH',
  '2chr': '2CH',
  jb: 'JOB',
  ps: 'PSA',
  pss: 'PSA',
  psa: 'PSA',
  psalm: 'PSA',
  prv: 'PRO',
  pr: 'PRO',
  qoh: 'ECC',
  sng: 'SNG',
  sos: 'SNG',
  songofsongs: 'SNG',
  songs: 'SNG',
  canticles: 'SNG',
  jer: 'JER',
  jr: 'JER',
  lm: 'LAM',
  ezk: 'EZK',
  dn: 'DAN',
  jl: 'JOL',
  ob: 'OBA',
  jnh: 'JON',
  mi: 'MIC',
  na: 'NAM',
  hb: 'HAB',
  zp: 'ZEP',
  hg: 'HAG',
  zc: 'ZEC',
  ml: 'MAL',
  mt: 'MAT',
  mk: 'MRK',
  mrk: 'MRK',
  lk: 'LUK',
  jn: 'JHN',
  jhn: 'JHN',
  rm: 'ROM',
  '1cor': '1CO',
  '2cor': '2CO',
  // "Phil" is the standard short form of Philippians; Philemon is "Phlm".
  phil: 'PHP',
  php: 'PHP',
  phlm: 'PHM',
  phm: 'PHM',
  '1thess': '1TH',
  '2thess': '2TH',
  '1tm': '1TI',
  '2tm': '2TI',
  jas: 'JAS',
  jm: 'JAS',
  '1pt': '1PE',
  '2pt': '2PE',
  '1jn': '1JN',
  '2jn': '2JN',
  '3jn': '3JN',
  rv: 'REV',
};

const squash = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

// Full names without spaces: "1corinthians", "songofsolomon".
const FULL_NAMES = BIBLE_INDEX.books.map((b) => ({ id: b.id, key: squash(b.name) }));

/** The book these letters name, or null if none or more than one. */
export function findBook(text: string): BookId | null {
  const key = squash(text);
  // Two letters at least after any book number, so "J" or "1 J" never match.
  if (!/^[1-3]?[a-z]{2,}$/.test(key)) return null;
  if (ABBREVIATIONS[key]) return ABBREVIATIONS[key];
  const exact = FULL_NAMES.find((b) => b.key === key);
  if (exact) return exact.id;
  const starts = FULL_NAMES.filter((b) => b.key.startsWith(key));
  return starts.length === 1 ? starts[0].id : null;
}

// Book (optionally numbered), chapter, then optional :verse and -endVerse.
// "." is accepted between chapter and verse ("John 3.16").
const REFERENCE =
  /^([1-3]?\s*[a-z][a-z\s]*?)\.?\s*(\d{1,3})(?:\s*[:.]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?$/;

const versesIn = (book: BookId, chapter: number) =>
  BIBLE_INDEX.books.find((b) => b.id === book)?.verses[chapter - 1] ?? 0;

/** The reference typed, if it names a chapter and verses that exist. */
export function parseReference(text: string): VerseRef | null {
  const match = REFERENCE.exec(text.trim().toLowerCase().replace(/\s+/g, ' '));
  if (!match) return null;
  const book = findBook(match[1]);
  if (!book) return null;

  let chapter = Number(match[2]);
  let verse = match[3] ? Number(match[3]) : undefined;
  const endVerse = match[4] ? Number(match[4]) : undefined;
  const chapters = BIBLE_INDEX.books.find((b) => b.id === book)!.verses.length;

  // In a one-chapter book, "Jude 5" means verse 5.
  if (chapters === 1 && verse === undefined && chapter > 1) {
    verse = chapter;
    chapter = 1;
  }

  if (chapter < 1 || chapter > chapters) return null;
  const count = versesIn(book, chapter);
  if (verse !== undefined && (verse < 1 || verse > count)) return null;
  if (endVerse !== undefined && (verse === undefined || endVerse < verse || endVerse > count)) {
    return null;
  }

  const ref: VerseRef = { book, chapter };
  if (verse !== undefined) ref.verse = verse;
  if (endVerse !== undefined && endVerse !== verse) ref.endVerse = endVerse;
  return ref;
}

/** "John 3:16", "John 3:16-18", "Psalm 23". */
export function formatReference({ book, chapter, verse, endVerse }: VerseRef): string {
  const title = chapterTitle({ book, chapter });
  if (verse === undefined) return title;
  return `${title}:${verse}${endVerse !== undefined ? `-${endVerse}` : ''}`;
}
