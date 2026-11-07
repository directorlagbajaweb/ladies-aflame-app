import { parseVerse } from './navigation';
import {
  buildSearchIndex,
  highlight,
  loadSearchIndex,
  MAX_RESULTS,
  queryWords,
  searchVerses,
  verseCount,
  type SearchVerse,
} from './search';

// Jest can't run import(); stand in for the generated loaders with require(),
// as bible.test.ts does.
jest.mock('./loaders', () => ({
  BOOK_LOADERS: new Proxy(
    {},
    { get: (_, id) => () => Promise.resolve({ default: require(`./books/${String(id)}.json`) }) }
  ),
}));

// Made-up test lines, not Scripture: they only exercise the matching rules.
const line = (verse: number, text: string): SearchVerse => ({
  ref: { book: 'GEN', chapter: 1, verse },
  text,
});
const SAMPLE = buildSearchIndex([
  line(1, 'Alpha bravo charlie.'),
  line(2, 'Bravo, CHARLIE; delta!'),
  line(3, 'The keeper’s lamp was lit.'),
  line(4, "The keeper's gate was shut."),
  line(5, 'They went down to Judæa by night.'),
  line(6, 'Travellers from Judaea arrived.'),
  line(7, 'Beer-sheba lay to the south.'),
]);

const found = (query: string) => searchVerses(SAMPLE, query)?.results.map((v) => v.ref.verse);

describe('word matching', () => {
  it('needs all the words', () => {
    expect(found('bravo')).toEqual([1, 2]);
    expect(found('bravo delta')).toEqual([2]);
    expect(found('alpha delta')).toEqual([]);
  });

  it('ignores case and punctuation', () => {
    expect(found('CHARLIE')).toEqual([1, 2]);
    expect(found('charlie, delta!')).toEqual([2]);
    expect(found('sheba')).toEqual([7]);
  });

  it('treats ’ the same as \'', () => {
    expect(found("keeper's")).toEqual([3, 4]);
    expect(found('keeper’s')).toEqual([3, 4]);
  });

  it('treats æ the same as ae', () => {
    expect(found('judaea')).toEqual([5, 6]);
    expect(found('Judæa')).toEqual([5, 6]);
  });

  it('matches the start of a word', () => {
    expect(found('keep')).toEqual([3, 4]);
    expect(found('eeper')).toEqual([]);
  });
});

describe('short queries', () => {
  it('does not search below 2 characters', () => {
    expect(queryWords('')).toBeNull();
    expect(queryWords('a')).toBeNull();
    expect(queryWords(' b ')).toBeNull();
    expect(queryWords('...')).toBeNull();
    expect(searchVerses(SAMPLE, 'b')).toBeNull();
    expect(queryWords('be')).toEqual(['be']);
  });
});

describe('result limit and count', () => {
  const many = buildSearchIndex(
    Array.from({ length: 250 }, (_, i) => line(i + 1, i % 2 ? 'odd line' : 'even line'))
  );

  it('counts every match but returns at most 100', () => {
    const all = searchVerses(many, 'line')!;
    expect(all.total).toBe(250);
    expect(all.results).toHaveLength(MAX_RESULTS);
    expect(all.results[0].ref.verse).toBe(1);

    const even = searchVerses(many, 'even')!;
    expect(even.total).toBe(125);
    expect(even.results).toHaveLength(100);
  });

  it('writes the count', () => {
    expect(verseCount(1)).toBe('1 verse');
    expect(verseCount(23)).toBe('23 verses');
    expect(verseCount(1234)).toBe('1,234 verses');
  });
});

describe('highlight', () => {
  it('marks the matched words and keeps the whole verse', () => {
    const text = 'The keeper’s lamp was lit.';
    const parts = highlight(text, "keeper's lit");
    expect(parts.map((p) => p.text).join('')).toBe(text);
    expect(parts.filter((p) => p.match).map((p) => p.text)).toEqual(['keeper’s', 'lit']);
  });
});

describe('reading screen verse', () => {
  it('accepts only a verse that exists in the chapter', () => {
    const john3 = { book: 'JHN' as const, chapter: 3 };
    expect(parseVerse(john3, '16')).toBe(16);
    expect(parseVerse(john3, '36')).toBe(36);
    expect(parseVerse(john3, '37')).toBeNull();
    expect(parseVerse(john3, '0')).toBeNull();
    expect(parseVerse(john3, '16abc')).toBeNull();
    expect(parseVerse(john3, undefined)).toBeNull();
  });
});

describe('the real text', () => {
  it('loads every book once and finds words across the Bible', async () => {
    const index = await loadSearchIndex();
    expect(await loadSearchIndex()).toBe(index); // kept in memory
    expect(index.verses).toHaveLength(31102);

    // Acts 1:8 spells it "Judæa" in this text.
    const ae = searchVerses(index, 'judaea')!;
    expect(ae.total).toBe(searchVerses(index, 'judæa')!.total);
    expect(ae.results.map((v) => `${v.ref.book} ${v.ref.chapter}:${v.ref.verse}`)).toContain('ACT 1:8');

    expect(searchVerses(index, "Lord's")!.total).toBe(searchVerses(index, 'LORD’S')!.total);
    expect(searchVerses(index, "Lord's")!.total).toBeGreaterThan(0);
  });
});
