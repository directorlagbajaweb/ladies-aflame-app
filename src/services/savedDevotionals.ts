import { DAYS_IN_YEAR, type Devotional } from '@/content/devotionals';
import { FIRST_DAY } from '@/content/devotionals/today';
import { createSavedSync } from '@/services/savedSync';
import { isDateKey, type DateKey } from '@/services/streak';

/*
 * Saved (bookmarked) devotionals: on the phone and, signed in, in
 * saved_devotionals (supabase/migrations/0010_saved_devotionals.sql). How
 * they sync is in savedSync.ts.
 */

export type SavedDevotional = {
  /** 1 to 365: what identifies it. */
  day: number;
  title: string;
  reference: string;
  text: string;
  /** The devotional's own date, "2027-01-01". */
  date: DateKey;
  /** When it was saved (ms), for the order of the list. */
  savedAt: number;
};

/** What Save keeps of a devotional. Before launch, Day 1 shows early: its date is still 1 January 2027. */
export function toSaved(devotional: Devotional, date: DateKey, savedAt: number): SavedDevotional {
  return {
    day: devotional.day,
    title: devotional.title,
    reference: devotional.verse.reference,
    text: devotional.verse.text,
    date: date < FIRST_DAY ? FIRST_DAY : date,
    savedAt,
  };
}

function clean(value: unknown): SavedDevotional | null {
  const { day, title, reference, text, date, savedAt } = (value ?? {}) as Partial<SavedDevotional>;
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > DAYS_IN_YEAR) return null;
  if (typeof title !== 'string' || typeof reference !== 'string' || typeof text !== 'string') return null;
  if (!isDateKey(date)) return null;
  return { day, title, reference, text, date, savedAt: Number.isFinite(savedAt) ? savedAt! : 0 };
}

export const savedDevotionals = createSavedSync<SavedDevotional>({
  storageKey: 'ladiesaflame.savedDevotionals',
  table: 'saved_devotionals',
  idColumn: 'day',
  columns: 'day, title, verse_reference, verse_text, devotional_date, saved_at',
  id: (item) => String(item.day),
  clean,
  toRow: (i) => ({
    day: i.day,
    title: i.title,
    verse_reference: i.reference,
    verse_text: i.text,
    devotional_date: i.date,
    saved_at: new Date(i.savedAt).toISOString(),
  }),
  fromRow: (r) => ({
    day: r.day,
    title: r.title,
    reference: r.verse_reference,
    text: r.verse_text,
    date: r.devotional_date,
    savedAt: Date.parse(String(r.saved_at)),
  }),
});
