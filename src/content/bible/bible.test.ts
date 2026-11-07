// Node built-ins, typed locally: the project has no @types/node, and adding it
// would be a new dependency. (The crypto mock in src/testing does the same.)
declare const __dirname: string;
const { createHash } = require('crypto') as {
  createHash(alg: 'sha256'): { update(data: Uint8Array): { digest(enc: 'hex'): string } };
};
const { readdirSync, readFileSync, statSync } = require('fs') as {
  readdirSync(path: string): string[];
  readFileSync(path: string): Uint8Array;
  readFileSync(path: string, encoding: 'utf8'): string;
  statSync(path: string): { isDirectory(): boolean };
};
const { join, relative } = require('path') as {
  join(...parts: string[]): string;
  relative(from: string, to: string): string;
};

import settings from '../../../data/bible-source.json';
import { BIBLE_INDEX, loadBook, type BibleBook } from './bible';

/*
 * Checks on the generated Bible files. Structure (books, chapter counts) is
 * stated here independently of the build script. The spot-check verses below
 * were pasted in by script from the pinned source and confirmed against an
 * independent copy (thiagobodruk/bible en_kjv); none was typed from memory.
 */

const ROOT = join(__dirname, '..', '..', '..');

// Jest can't run import() without an experimental Node flag, so stand in for
// the generated loaders with require(). loaders.ts itself is checked below.
jest.mock('./loaders', () => ({
  BOOK_LOADERS: new Proxy(
    {},
    { get: (_, id) => () => Promise.resolve({ default: require(`./books/${String(id)}.json`) }) }
  ),
}));

// The 66 books in canonical order, with their standard chapter counts.
const CANON: [string, number][] = [
  ['GEN', 50], ['EXO', 40], ['LEV', 27], ['NUM', 36], ['DEU', 34], ['JOS', 24],
  ['JDG', 21], ['RUT', 4], ['1SA', 31], ['2SA', 24], ['1KI', 22], ['2KI', 25],
  ['1CH', 29], ['2CH', 36], ['EZR', 10], ['NEH', 13], ['EST', 10], ['JOB', 42],
  ['PSA', 150], ['PRO', 31], ['ECC', 12], ['SNG', 8], ['ISA', 66], ['JER', 52],
  ['LAM', 5], ['EZK', 48], ['DAN', 12], ['HOS', 14], ['JOL', 3], ['AMO', 9],
  ['OBA', 1], ['JON', 4], ['MIC', 7], ['NAM', 3], ['HAB', 3], ['ZEP', 3],
  ['HAG', 2], ['ZEC', 14], ['MAL', 4],
  ['MAT', 28], ['MRK', 16], ['LUK', 24], ['JHN', 21], ['ACT', 28], ['ROM', 16],
  ['1CO', 16], ['2CO', 13], ['GAL', 6], ['EPH', 6], ['PHP', 4], ['COL', 4],
  ['1TH', 5], ['2TH', 3], ['1TI', 6], ['2TI', 4], ['TIT', 3], ['PHM', 1],
  ['HEB', 13], ['JAS', 5], ['1PE', 5], ['2PE', 3], ['1JN', 5], ['2JN', 1],
  ['3JN', 1], ['JUD', 1], ['REV', 22],
];

// Verse text may contain only letters, spaces and this punctuation, including
// the source's curly apostrophe (’), its one em dash (—) and its æ / Æ
// spellings (Cæsar, Judæa, Æneas).
const ALLOWED = /^[A-Za-zæÆ ,.:;?!’()\-—]+$/;
const MARKUP = /[\[\]¶<>{}\\|]|\b[HG]\d+\b|\s{2,}|^\s|\s$/;

const SPOT_CHECKS: [string, number, number, string][] = [
  ['JOB', 8, 7, "Though thy beginning was small, yet thy latter end should greatly increase."],
  ['PSA', 23, 1, "The LORD is my shepherd; I shall not want."],
  ['JHN', 3, 16, "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."],
  ['EST', 8, 9, "Then were the king’s scribes called at that time in the third month, that is, the month Sivan, on the three and twentieth day thereof; and it was written according to all that Mordecai commanded unto the Jews, and to the lieutenants, and the deputies and rulers of the provinces which are from India unto Ethiopia, an hundred twenty and seven provinces, unto every province according to the writing thereof, and unto every people after their language, and to the Jews according to their writing, and according to their language."],
  ['REV', 22, 21, "The grace of our Lord Jesus Christ be with you all. Amen."],
];

const books: BibleBook[] = CANON.map(([id]) =>
  JSON.parse(readFileSync(join(__dirname, 'books', `${id}.json`), 'utf8'))
);
const verse = (id: string, c: number, v: number) =>
  books.find((b) => b.id === id)!.chapters[c - 1][v - 1];

describe('Bible structure', () => {
  it('has the 66 books in canonical order, in the index and as files', () => {
    expect(BIBLE_INDEX.books.map((b) => b.id)).toEqual(CANON.map(([id]) => id));
    expect(books.map((b) => b.id)).toEqual(CANON.map(([id]) => id));
    expect(readdirSync(join(__dirname, 'books')).filter((f) => f.endsWith('.json'))).toHaveLength(66);
  });

  it('has the standard chapter count for every book, 1,189 in total', () => {
    for (const [id, chapters] of CANON) {
      expect([id, BIBLE_INDEX.books.find((b) => b.id === id)!.verses.length]).toEqual([id, chapters]);
      expect([id, books.find((b) => b.id === id)!.chapters.length]).toEqual([id, chapters]);
    }
    expect(BIBLE_INDEX.books.reduce((n, b) => n + b.verses.length, 0)).toBe(1189);
  });

  it('has 31,102 verses, numbered without gaps, matching the index', () => {
    let total = 0;
    for (const book of books) {
      const counts = BIBLE_INDEX.books.find((b) => b.id === book.id)!.verses;
      book.chapters.forEach((verses, i) => {
        expect(verses.length).toBeGreaterThan(0);
        expect([book.id, i + 1, verses.length]).toEqual([book.id, i + 1, counts[i]]);
        total += verses.length;
      });
    }
    expect(total).toBe(31102);
  });

  it('points paragraph starts, titles and headings at verses that exist', () => {
    for (const book of books) {
      const has = (c: string, v?: string) => {
        const chapter = book.chapters[Number(c) - 1];
        return chapter !== undefined && (v === undefined || chapter[Number(v) - 1] !== undefined);
      };
      for (const [c, vs] of Object.entries(book.paragraphs ?? {})) {
        for (const v of vs) expect([book.id, c, v, has(c, String(v))]).toEqual([book.id, c, v, true]);
      }
      for (const c of Object.keys(book.titles ?? {})) expect([book.id, c, has(c)]).toEqual([book.id, c, true]);
      for (const [c, hs] of Object.entries(book.headings ?? {})) {
        for (const v of Object.keys(hs)) expect([book.id, c, v, has(c, v)]).toEqual([book.id, c, v, true]);
      }
    }
  });
});

describe('Bible text', () => {
  it('has no empty verses and no stray markup', () => {
    const bad: string[] = [];
    for (const book of books) {
      book.chapters.forEach((verses, c) =>
        verses.forEach((text, v) => {
          if (!text || MARKUP.test(text) || !ALLOWED.test(text)) {
            bad.push(`${book.id} ${c + 1}:${v + 1}`);
          }
        })
      );
      const extras = [
        ...Object.values(book.titles ?? {}),
        ...Object.values(book.headings ?? {}).flatMap((h) => Object.values(h)),
        ...(book.subscription ? [book.subscription] : []),
      ];
      for (const text of extras) if (!text || MARKUP.test(text)) bad.push(`${book.id}: ${text}`);
    }
    expect(bad).toEqual([]);
  });

  it.each(SPOT_CHECKS)('%s %i:%i matches the pinned source', (id, c, v, expected) => {
    expect(verse(id, c, v)).toBe(expected);
  });

  it('has Job 8:7 exactly as approved', () => {
    expect(verse('JOB', 8, 7)).toBe(
      'Though thy beginning was small, yet thy latter end should greatly increase.'
    );
  });

  it('keeps Psalm titles apart from verse 1', () => {
    expect(books.find((b) => b.id === 'PSA')!.titles?.['23']).toBe('A Psalm of David.');
    expect(verse('PSA', 23, 1).startsWith('The LORD')).toBe(true);
  });

  it('makes exactly one change to the source: the brackets in 1 John 2:23', () => {
    expect(BIBLE_INDEX.changes).toHaveLength(1);
    expect(BIBLE_INDEX.changes[0]).toMatchObject({
      book: '1JN', chapter: 2, verse: 23, find: '[but]', replace: 'but',
    });
    expect(verse('1JN', 2, 23)).toContain('but he that acknowledgeth the Son hath the Father also');
    expect(verse('1JN', 2, 23)).not.toMatch(/[[\]]/);
    expect(readFileSync(join(__dirname, 'NOTICE'), 'utf8')).toContain('1JN 2:23');
  });
});

describe('Bible source', () => {
  it('was built from the pinned source file', () => {
    const zip = readFileSync(join(ROOT, settings.source.file));
    const actual = createHash('sha256').update(zip).digest('hex');
    expect(actual).toBe(settings.source.sha256);
    expect(BIBLE_INDEX.source.sha256).toBe(settings.source.sha256);
  });
});

describe('Bible loading', () => {
  it('loads a book on demand', async () => {
    const job = await loadBook('JOB');
    expect(job.chapters[7][6]).toBe(verse('JOB', 8, 7));
    expect(await loadBook('JOB')).toBe(job); // cached
  });

  it('never imports book files outside the lazy loaders', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|jsx)$/.test(name) && !name.endsWith('.test.ts')) files.push(path);
      }
    };
    walk(join(ROOT, 'src'));

    const loaders = join(__dirname, 'loaders.ts');
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const rel = relative(ROOT, file);
      if (file === loaders) {
        const refs = source.split('\n').filter((l) => l.includes('books/'));
        expect(refs).toHaveLength(66);
        for (const line of refs) expect(line).toMatch(/^\s+'\w+': \(\) => import\('\.\/books\/\w+\.json'\),$/);
      } else {
        expect([rel, /books\/\w+\.json/.test(source)]).toEqual([rel, false]);
      }
    }
  });
});
