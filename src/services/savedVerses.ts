import type { BookId } from '@/content/bible/bible';
import { chapterTitle, parseChapterRef, parseVerse } from '@/content/bible/navigation';
import { createSavedSync } from '@/services/savedSync';

/*
 * Bible verses saved from the reader: on the phone and, signed in, in
 * saved_verses (supabase/migrations/0011_saved_verses.sql). How they sync is
 * in savedSync.ts. Only the verses someone saves are sent, never what they
 * read.
 */

type VerseRef = { book: BookId; chapter: number; verse: number };
export type SavedVerse = VerseRef & {
  text: string;
  /** When it was saved (ms), for the order of the list. */
  savedAt: number;
};

/** "JHN.3.16": what identifies a verse, on the phone and in the table. */
export const verseKey = (v: VerseRef) => `${v.book}.${v.chapter}.${v.verse}`;

/** "John 3:16". */
export const verseReference = (v: VerseRef) => `${chapterTitle(v)}:${v.verse}`;

function clean(value: unknown): SavedVerse | null {
  const v = (value ?? {}) as Partial<SavedVerse>;
  const ref = parseChapterRef(v.book, String(v.chapter));
  const verse = ref && parseVerse(ref, String(v.verse));
  if (!ref || !verse || typeof v.text !== 'string') return null;
  return { ...ref, verse, text: v.text, savedAt: Number.isFinite(v.savedAt) ? v.savedAt! : 0 };
}

export const savedVerses = createSavedSync<SavedVerse>({
  storageKey: 'ladiesaflame.savedVerses',
  table: 'saved_verses',
  idColumn: 'verse_id',
  columns: 'verse_id, verse_text, saved_at',
  id: verseKey,
  clean,
  toRow: (v) => ({
    verse_id: verseKey(v),
    verse_reference: verseReference(v),
    verse_text: v.text,
    saved_at: new Date(v.savedAt).toISOString(),
  }),
  fromRow: (r) => {
    const [book, chapter, verse] = String(r.verse_id).split('.');
    return { book, chapter, verse, text: r.verse_text, savedAt: Date.parse(String(r.saved_at)) };
  },
});
