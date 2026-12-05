import { BIBLE_INDEX, loadBook } from './bible';
import type { VerseRef } from './reference';

/*
 * Word search over every verse. The matching logic is pure; loadSearchIndex()
 * reads all 66 books through the existing lazy loaders the first time it is
 * called (never at app start) and keeps the result in memory.
 *
 * Matching ignores case and punctuation, treats ’ the same as ' and æ the
 * same as ae, and needs ALL the typed words. A typed word matches any word
 * in the verse that starts with it, so "love" also finds "loved" and "lovest".
 *
 * Search text is never logged, stored or sent anywhere.
 */

export type SearchVerse = { ref: Required<Pick<VerseRef, 'book' | 'chapter' | 'verse'>>; text: string };

export type SearchIndex = {
  verses: SearchVerse[];
  /** Each verse's words, normalised, as " word word word ". */
  words: string[];
};

export type SearchResult = { total: number; results: SearchVerse[] };

export const MIN_QUERY_LENGTH = 2;
export const MAX_RESULTS = 100;

// Letters and digits, plus apostrophes inside words ("LORD’s").
// The only letters in this text outside A–Z are æ and Æ.
const WORD = /[A-Za-z0-9æÆ’']+/g;

/** One word in its search form: lower case, no apostrophes, æ as ae. */
export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/æ/g, 'ae').replace(/[’']/g, '');
}

/** The words of a text in search form. Punctuation and hyphens split words. */
export function wordsOf(text: string): string[] {
  return (text.match(WORD) ?? []).map(normalizeWord).filter(Boolean);
}

/** The typed words, or null when the query is too short to search. */
export function queryWords(query: string): string[] | null {
  if (query.trim().length < MIN_QUERY_LENGTH) return null;
  const words = [...new Set(wordsOf(query))];
  return words.length ? words : null;
}

export function buildSearchIndex(verses: SearchVerse[]): SearchIndex {
  return { verses, words: verses.map((v) => ` ${wordsOf(v.text).join(' ')} `) };
}

/** Verses containing all the typed words, in Bible order, at most `limit`. */
export function searchVerses(index: SearchIndex, query: string, limit = MAX_RESULTS): SearchResult | null {
  const words = queryWords(query);
  if (!words) return null;
  const needles = words.map((w) => ` ${w}`);
  const results: SearchVerse[] = [];
  let total = 0;
  for (let i = 0; i < index.words.length; i += 1) {
    const haystack = index.words[i];
    if (needles.every((n) => haystack.includes(n))) {
      total += 1;
      if (results.length < limit) results.push(index.verses[i]);
    }
  }
  return { total, results };
}

export type Segment = { text: string; match: boolean };

/** Splits a verse into plain and matched parts, for showing matches highlighted. */
export function highlight(text: string, query: string): Segment[] {
  const words = queryWords(query) ?? [];
  const segments: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const word = normalizeWord(m[0]);
    if (!words.some((w) => word.startsWith(w))) continue;
    const start = m.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start), match: false });
    segments.push({ text: m[0], match: true });
    last = start + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return segments;
}

/** "1 verse", "23 verses", "1,234 verses". */
export function verseCount(n: number): string {
  const digits = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${digits} ${n === 1 ? 'verse' : 'verses'}`;
}

let loading: Promise<SearchIndex> | null = null;

/** Loads every book once, on the first search, and keeps the index in memory. */
export function loadSearchIndex(): Promise<SearchIndex> {
  if (!loading) {
    loading = Promise.all(BIBLE_INDEX.books.map((b) => loadBook(b.id))).then((books) => {
      const verses: SearchVerse[] = [];
      for (const book of books) {
        book.chapters.forEach((chapter, c) =>
          chapter.forEach((text, v) =>
            verses.push({ ref: { book: book.id, chapter: c + 1, verse: v + 1 }, text })
          )
        );
      }
      return buildSearchIndex(verses);
    });
    // Let a failed load be retried on the next search.
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}
