import { chapterTitle, verseCount } from '@/content/bible/navigation';

import type { Devotional, Passage } from './types';

/*
 * What the Read screen shows for a day, in order. Pure: the screen only lays
 * these out. Sections that have nothing for the day are left out.
 */

/** One "Today's reading" row: opens the Bible reader with the passage highlighted. */
export type ReadingRow = {
  /** House style, en dash for ranges: "Luke 18:1–8". */
  label: string;
  /** For screen readers: "Open Luke 18:1 to 8 in the Bible". */
  accessibilityLabel: string;
  /** Route parameters for /read/[book]/[chapter]. */
  params: { book: string; chapter: string; verse: string; end?: string };
};

export const READ_HEADINGS = {
  reading: "Today's reading",
  reflection: 'Devotional Reflection',
  selfReflection: 'Practical Self-Reflection',
  prayer: 'Prayer',
  weeklyTheme: 'Weekly theme',
  journal: 'Write in your journal',
} as const;

export type ReadSection =
  | { kind: 'title'; text: string }
  | { kind: 'verseLabel'; text: string }
  | { kind: 'verse'; text: string; reference: string }
  | { kind: 'weeklyTheme'; label: string; text: string }
  | { kind: 'reading'; heading: string; rows: ReadingRow[] }
  | { kind: 'reflection'; heading: string; paragraphs: string[] }
  | { kind: 'selfReflection'; heading: string; questions: string[] }
  | { kind: 'prayer'; heading: string; paragraphs: string[] }
  | { kind: 'journal'; label: string };

export type ReadSectionKind = ReadSection['kind'];

/** "Luke 18:1–8", "Acts 16:40", or "Ruth 1:16–2:3" across chapters. */
export function passageLabel(p: Passage, dash = '–'): string {
  const start = `${chapterTitle(p)}:${p.verse}`;
  if (p.endChapter !== undefined && p.endChapter !== p.chapter) {
    return `${start}${dash}${p.endChapter}:${p.endVerse ?? 1}`;
  }
  const hasEnd = p.endVerse !== undefined && p.endVerse !== p.verse;
  return hasEnd ? `${start}${dash}${p.endVerse}` : start;
}

/**
 * A reading row. The reader shows one chapter, so a passage that runs into
 * the next chapter is highlighted to the end of its first chapter.
 */
export function readingRow(p: Passage): ReadingRow {
  const crossesChapter = p.endChapter !== undefined && p.endChapter !== p.chapter;
  const end = crossesChapter ? verseCount(p) : p.endVerse;
  return {
    label: passageLabel(p),
    accessibilityLabel: `Open ${passageLabel(p, ' to ')} in the Bible`,
    params: {
      book: p.book,
      chapter: String(p.chapter),
      verse: String(p.verse),
      ...(end !== undefined && end > p.verse && { end: String(end) }),
    },
  };
}

/**
 * One row per passage. A day with a single passage keeps its own reference as
 * written ("Psalm 73" for the whole psalm); several passages are labelled one
 * by one ("Jonah 1:1–3", "Jonah 2:1–10").
 */
export function readingRows(reading: NonNullable<Devotional['reading']>): ReadingRow[] {
  const rows = reading.passages.map((p) => readingRow(p));
  if (rows.length !== 1) return rows;
  return [
    {
      ...rows[0],
      label: reading.reference,
      accessibilityLabel: `Open ${reading.reference.replace(/–/g, ' to ')} in the Bible`,
    },
  ];
}

export function buildReadSections(d: Devotional): ReadSection[] {
  const sections: ReadSection[] = [{ kind: 'title', text: d.title }];
  if (d.verse.label) sections.push({ kind: 'verseLabel', text: d.verse.label });
  sections.push({ kind: 'verse', text: d.verse.text, reference: d.verse.reference });
  if (d.weeklyTheme) {
    sections.push({ kind: 'weeklyTheme', label: READ_HEADINGS.weeklyTheme, text: d.weeklyTheme });
  }
  if (d.reading && d.reading.passages.length > 0) {
    sections.push({
      kind: 'reading',
      heading: READ_HEADINGS.reading,
      rows: readingRows(d.reading),
    });
  }
  if (d.reflection.length > 0) {
    sections.push({
      kind: 'reflection',
      heading: READ_HEADINGS.reflection,
      paragraphs: d.reflection,
    });
  }
  if (d.selfReflection.length > 0) {
    sections.push({
      kind: 'selfReflection',
      heading: READ_HEADINGS.selfReflection,
      questions: d.selfReflection,
    });
  }
  // After the questions and before the journal button, so the button stays last.
  if (d.prayer.length > 0) {
    sections.push({ kind: 'prayer', heading: READ_HEADINGS.prayer, paragraphs: d.prayer });
  }
  sections.push({ kind: 'journal', label: READ_HEADINGS.journal });
  return sections;
}
