import { BIBLE_INDEX, loadBook, type BookId } from '@/content/bible/bible';
import { DAYS_IN_YEAR, DEVOTIONALS, getDevotional, type Passage } from './index';

/*
 * Checks on the generated devotionals-2027.json (scripts/build-devotionals.py).
 * Every verse and reading must exist in the bundled KJV, and the verse text
 * must be the bundled KJV text, word for word.
 */

// Jest can't run import() without an experimental Node flag, so stand in for
// the generated Bible loaders with require(), as bible.test.ts does.
jest.mock('@/content/bible/loaders', () => ({
  BOOK_LOADERS: new Proxy(
    {},
    {
      get: (_, id) => () =>
        Promise.resolve({ default: require(`../bible/books/${String(id)}.json`) }),
    }
  ),
}));

const versesIn = (book: BookId, chapter: number) =>
  BIBLE_INDEX.books.find((b) => b.id === book)?.verses[chapter - 1] ?? 0;

/** Every verse of a passage as [chapter, verse], or null if any does not exist. */
function versesOf(p: Passage): [number, number][] | null {
  const endChapter = p.endChapter ?? p.chapter;
  const endVerse = p.endVerse ?? p.verse;
  if (!BIBLE_INDEX.books.some((b) => b.id === p.book)) return null;
  if (p.verse < 1 || p.verse > versesIn(p.book, p.chapter)) return null;
  if (endChapter < p.chapter || endVerse < 1 || endVerse > versesIn(p.book, endChapter)) return null;
  if (endChapter === p.chapter && endVerse < p.verse) return null;
  const out: [number, number][] = [];
  for (let c = p.chapter; c <= endChapter; c++) {
    const first = c === p.chapter ? p.verse : 1;
    const last = c === endChapter ? endVerse : versesIn(p.book, c);
    for (let v = first; v <= last; v++) out.push([c, v]);
  }
  return out;
}

const filled = (items: string[]) => items.length > 0 && items.every((s) => s.trim() !== '');

it('has exactly 365 days, numbered 1 to 365 in order', () => {
  expect(DEVOTIONALS).toHaveLength(DAYS_IN_YEAR);
  DEVOTIONALS.forEach((d, i) => expect(d.day).toBe(i + 1));
});

it('getDevotional returns a day by number, and null outside 1 to 365', () => {
  expect(getDevotional(1)?.day).toBe(1);
  expect(getDevotional(365)?.day).toBe(365);
  for (const n of [0, 366, -1, 1.5, NaN]) expect(getDevotional(n)).toBeNull();
});

it('every day has a title, a KJV verse, a reflection and a prayer', () => {
  for (const d of DEVOTIONALS) {
    expect([d.day, d.title.trim()]).not.toEqual([d.day, '']);
    expect([d.day, d.verse.reference.trim() !== '', d.verse.text.trim() !== '']).toEqual([
      d.day,
      true,
      true,
    ]);
    expect([d.day, filled(d.reflection), filled(d.prayer)]).toEqual([d.day, true, true]);
  }
});

it('every verse and reading passage exists in the bundled Bible', () => {
  for (const d of DEVOTIONALS) {
    const passages = [...d.verse.passages, ...(d.reading?.passages ?? [])];
    expect([d.day, d.verse.passages.length > 0]).toEqual([d.day, true]);
    for (const p of passages) expect([d.day, p, versesOf(p) !== null]).toEqual([d.day, p, true]);
  }
});

it('the verse text is the bundled KJV text for the reference', async () => {
  for (const d of DEVOTIONALS) {
    const parts: string[] = [];
    for (const p of d.verse.passages) {
      const book = await loadBook(p.book);
      for (const [c, v] of versesOf(p)!) parts.push(book.chapters[c - 1][v - 1]);
    }
    expect([d.day, d.verse.text]).toEqual([d.day, parts.join(' ')]);
  }
});

it('only Day 63 has no reading', () => {
  const none = DEVOTIONALS.filter((d) => d.reading === null).map((d) => d.day);
  expect(none.every((day) => day === 63)).toBe(true);
  for (const d of DEVOTIONALS) {
    if (d.reading) expect([d.day, d.reading.passages.length > 0]).toEqual([d.day, true]);
  }
});

it('self-reflection is empty only on Days 1 to 5', () => {
  const empty = DEVOTIONALS.filter((d) => d.selfReflection.length === 0).map((d) => d.day);
  expect(empty).toEqual([1, 2, 3, 4, 5]);
  for (const d of DEVOTIONALS) {
    if (d.selfReflection.length) expect([d.day, filled(d.selfReflection)]).toEqual([d.day, true]);
  }
});

it('the clean-up left no hidden characters, straight quotes or capitals titles', () => {
  for (const d of DEVOTIONALS) {
    const text = JSON.stringify(d);
    expect([d.day, /[​-‏‪-‮⁠⁦-⁩﻿ ]/.test(text)]).toEqual(
      [d.day, false]
    );
    const strings = [d.title, ...d.reflection, ...d.selfReflection, ...d.prayer, d.verse.text];
    expect([d.day, strings.some((s) => /["']/.test(s))]).toEqual([d.day, false]);
    expect([d.day, d.title === d.title.toUpperCase()]).toEqual([d.day, false]);
    expect([d.day, d.selfReflection.some((q) => /^\d+[.)]\s/.test(q))]).toEqual([d.day, false]);
  }
});

it('references use the house style', () => {
  for (const d of DEVOTIONALS) {
    for (const ref of [d.verse.reference, d.reading?.reference ?? 'Psalm 1']) {
      expect([d.day, ref, /^(?:[1-3] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? [\d:–,; A-Za-z]+$/.test(ref)]).toEqual([d.day, ref, true]);
      expect([d.day, ref, /[-]|\b(?:I|II|III|NKJV|KJV|Psalms)\b/.test(ref)]).toEqual([d.day, ref, false]);
    }
  }
});
