import { parseVerseRange } from '@/content/bible/navigation';

import { DEVOTIONALS, getDevotional, type Devotional } from './index';
import {
  buildReadSections,
  passageLabel,
  readingRow,
  readingRows,
  type ReadSection,
} from './readSections';

const day = (n: number) => getDevotional(n) as Devotional;
const kinds = (n: number) => buildReadSections(day(n)).map((s) => s.kind);
const find = <K extends ReadSection['kind']>(n: number, kind: K) =>
  buildReadSections(day(n)).find((s) => s.kind === kind) as Extract<ReadSection, { kind: K }> | undefined;

describe('buildReadSections', () => {
  it('lists Day 1 in order, without the optional sections', () => {
    expect(kinds(1)).toEqual(['title', 'verse', 'reading', 'reflection', 'prayer', 'journal']);
    expect(find(1, 'title')?.text).toBe('God Is Still Working');
    expect(find(1, 'verse')?.reference).toBe('Isaiah 43:2');
  });

  it('shows the verse label above the verse only when the day has one', () => {
    expect(kinds(220)).toEqual([
      'title',
      'verseLabel',
      'verse',
      'reading',
      'reflection',
      'selfReflection',
      'prayer',
      'journal',
    ]);
    expect(find(220, 'verseLabel')?.text).toBe('Memory Verse');
    expect(find(28, 'verseLabel')?.text).toBe('Main Scripture');
    const withLabel = DEVOTIONALS.filter((d) => buildReadSections(d).some((s) => s.kind === 'verseLabel'));
    expect(withLabel.map((d) => d.day)).toEqual(DEVOTIONALS.filter((d) => d.verse.label).map((d) => d.day));
  });

  it('shows the weekly theme after the verse only when the day has one', () => {
    expect(kinds(231).slice(0, 4)).toEqual(['title', 'verse', 'weeklyTheme', 'reading']);
    expect(find(231, 'weeklyTheme')).toEqual({ kind: 'weeklyTheme', label: 'Weekly theme', text: 'The Word' });
    const withTheme = DEVOTIONALS.filter((d) => buildReadSections(d).some((s) => s.kind === 'weeklyTheme'));
    expect(withTheme.map((d) => d.day)).toEqual([231, 234, 235]);
  });

  it('has no reading section on Day 63', () => {
    expect(day(63).reading).toBeNull();
    expect(kinds(63)).not.toContain('reading');
    expect(kinds(63)).toEqual(['title', 'verse', 'reflection', 'selfReflection', 'prayer', 'journal']);
  });

  it('has no self-reflection section on Days 1 to 5, and has one from Day 6', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(kinds(n)).not.toContain('selfReflection');
    expect(kinds(6)).toContain('selfReflection');
  });

  it('gives Day 13 three reading rows, one per passage', () => {
    const rows = find(13, 'reading')?.rows ?? [];
    expect(rows.map((r) => r.label)).toEqual(['Jonah 1:1–3', 'Jonah 2:1–10', 'Jonah 3:1–10']);
    expect(rows.map((r) => r.accessibilityLabel)).toEqual([
      'Open Jonah 1:1 to 3 in the Bible',
      'Open Jonah 2:1 to 10 in the Bible',
      'Open Jonah 3:1 to 10 in the Bible',
    ]);
    expect(rows.map((r) => r.params)).toEqual([
      { book: 'JON', chapter: '1', verse: '1', end: '3' },
      { book: 'JON', chapter: '2', verse: '1', end: '10' },
      { book: 'JON', chapter: '3', verse: '1', end: '10' },
    ]);
  });

  it('keeps the reflection paragraphs and questions whole and in order', () => {
    expect(find(251, 'reflection')?.paragraphs).toEqual(day(251).reflection);
    expect(find(251, 'reflection')?.paragraphs).toHaveLength(10);
    expect(find(252, 'selfReflection')?.questions).toEqual(day(252).selfReflection);
  });

  it('shows the prayer, whole, after self-reflection and before the journal button', () => {
    expect(find(25, 'prayer')).toEqual({ kind: 'prayer', heading: 'Prayer', paragraphs: day(25).prayer });
    expect(find(13, 'prayer')?.paragraphs).toHaveLength(5);
    for (const d of DEVOTIONALS) {
      const k = buildReadSections(d).map((s) => s.kind);
      expect(k.slice(-2)).toEqual(['prayer', 'journal']);
      if (k.includes('selfReflection')) expect(k.indexOf('prayer')).toBe(k.indexOf('selfReflection') + 1);
      else expect(k.indexOf('prayer')).toBe(k.indexOf('reflection') + 1);
    }
  });

  it('leaves the prayer out for a day without one', () => {
    expect(buildReadSections({ ...day(1), prayer: [] }).map((s) => s.kind)).not.toContain('prayer');
  });

  it('always starts with the title and ends with the journal button', () => {
    for (const d of DEVOTIONALS) {
      const k = buildReadSections(d).map((s) => s.kind);
      expect(k[0]).toBe('title');
      expect(k[k.length - 1]).toBe('journal');
      expect(k).toContain('verse');
    }
  });
});

describe('reading rows', () => {
  it('labels a single verse, and the Psalms as "Psalm"', () => {
    expect(passageLabel({ book: 'ACT', chapter: 16, verse: 40 })).toBe('Acts 16:40');
    expect(readingRow({ book: 'ACT', chapter: 16, verse: 40 }).params).toEqual({
      book: 'ACT',
      chapter: '16',
      verse: '40',
    });
    expect(passageLabel({ book: 'PSA', chapter: 103, verse: 1, endVerse: 5 })).toBe('Psalm 103:1–5');
  });

  it('highlights a passage that runs into the next chapter to the end of its first chapter', () => {
    // Ruth 1 has 22 verses.
    const row = readingRow({ book: 'RUT', chapter: 1, verse: 16, endChapter: 2, endVerse: 3 });
    expect(row.label).toBe('Ruth 1:16–2:3');
    expect(row.accessibilityLabel).toBe('Open Ruth 1:16 to 2:3 in the Bible');
    expect(row.params).toEqual({ book: 'RUT', chapter: '1', verse: '16', end: '22' });
  });

  it('matches the day reference and opens a valid range for every passage of the year', () => {
    for (const d of DEVOTIONALS) {
      for (const p of d.reading?.passages ?? []) {
        const row = readingRow(p);
        const ref = { book: p.book, chapter: p.chapter };
        const range = parseVerseRange(ref, row.params.verse, row.params.end);
        expect(range).toEqual({ first: p.verse, last: p.endVerse ?? p.verse });
      }
      const rows = d.reading ? readingRows(d.reading) : [];
      for (const r of rows) {
        // Every row's own chapter and verses appear in the day's reference.
        expect(d.reading!.reference).toContain(r.label.split(' ').pop()!.split(':').pop()!);
        expect(r.accessibilityLabel).toMatch(/^Open .+ in the Bible$/);
        expect(r.accessibilityLabel).not.toContain('–');
      }
    }
  });

  it('keeps a single passage as the day writes it', () => {
    expect(find(1, 'reading')?.rows.map((r) => [r.label, r.accessibilityLabel])).toEqual([
      ['Romans 8:28–39', 'Open Romans 8:28 to 39 in the Bible'],
    ]);
    // Day 112 reads the whole of Psalm 73.
    const [psalm] = find(112, 'reading')?.rows ?? [];
    expect(psalm.label).toBe('Psalm 73');
    expect(psalm.accessibilityLabel).toBe('Open Psalm 73 in the Bible');
    expect(psalm.params).toEqual({ book: 'PSA', chapter: '73', verse: '1', end: '28' });
  });

  it('labels two passages in one chapter one by one', () => {
    expect(find(14, 'reading')?.rows.map((r) => r.label)).toEqual([
      'Numbers 14:1–9',
      'Numbers 14:26–30',
    ]);
  });
});
