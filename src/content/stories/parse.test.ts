import { parseIndex, parseStory, parseSummary, parseTeaser } from './parse';

const row = {
  id: 'abc',
  slug: 'test-lost-sheep',
  title: 'Test: The lost sheep',
  reference_label: 'Luke 15:1–7',
  refs: [{ book: 'LUK', chapter: 15, verse: 1, endVerse: 7, label: 'Luke 15' }],
  cover_alt: 'A cover.',
  release_date: '2026-12-04',
  release_at: '2026-12-04T04:00:00+00:00',
  version: 2,
};
const passages = [
  { key: 'p1', text: 'One.', image: null, alt: null },
  { key: 'p5', text: 'Five.', image: 'p5.jpg', alt: 'A shepherd.' },
];

describe('parseSummary', () => {
  it('reads a list row', () => {
    expect(parseSummary(row)).toEqual({
      id: 'abc',
      slug: 'test-lost-sheep',
      title: 'Test: The lost sheep',
      referenceLabel: 'Luke 15:1–7',
      refs: [{ book: 'LUK', chapter: 15, verse: 1, endVerse: 7, label: 'Luke 15' }],
      coverAlt: 'A cover.',
      releaseDate: '2026-12-04',
      releaseAt: Date.parse('2026-12-04T04:00:00Z'),
      version: 2,
    });
  });

  it('reads back what it wrote (the cache)', () => {
    const s = parseSummary(row)!;
    expect(parseSummary(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('drops malformed rows', () => {
    expect(parseSummary({ ...row, version: 0 })).toBeNull();
    expect(parseSummary({ ...row, refs: [] })).toBeNull();
    expect(parseSummary({ ...row, refs: [{ book: 'LUK' }] })).toBeNull();
    expect(parseSummary({ ...row, release_date: '2026-13-01' })).toBeNull();
    expect(parseSummary({ ...row, release_at: 'soon' })).toBeNull();
    expect(parseSummary(null)).toBeNull();
  });
});

describe('parseStory', () => {
  it('reads a story with passages', () => {
    const s = parseStory({ ...row, passages });
    expect(s?.passages).toEqual(passages);
  });

  it('refuses a story without passages or with a broken one', () => {
    expect(parseStory(row)).toBeNull();
    expect(parseStory({ ...row, passages: [{ key: 'p1' }] })).toBeNull();
  });
});

describe('parseTeaser', () => {
  it('keeps only the title, cover description and time', () => {
    const t = parseTeaser({
      slug: 'test-sower',
      title: 'Test: The sower',
      cover_alt: 'A field.',
      release_date: '2026-12-07',
      release_at: '2026-12-07T04:00:00+00:00',
      passages: [{ key: 'p1', text: 'Should never be kept.' }],
    });
    expect(t).toEqual({
      slug: 'test-sower',
      title: 'Test: The sower',
      coverAlt: 'A field.',
      releaseDate: '2026-12-07',
      releaseAt: Date.parse('2026-12-07T04:00:00Z'),
    });
  });
});

describe('parseIndex', () => {
  it('reads the saved list, dropping broken entries', () => {
    const index = parseIndex({
      refreshedAt: 5,
      stories: [parseSummary(row), { slug: 'broken' }],
      next: null,
      saved: { 'test-lost-sheep': 2, bad: 'x' },
    });
    expect(index?.stories).toHaveLength(1);
    expect(index?.saved).toEqual({ 'test-lost-sheep': 2 });
  });

  it('refuses something that is not an index', () => {
    expect(parseIndex('nonsense')).toBeNull();
    expect(parseIndex({ stories: [] })).toBeNull();
  });
});
