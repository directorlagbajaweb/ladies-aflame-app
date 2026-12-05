import { revealTimings } from '@/content/onboarding';

import {
  bibleHref,
  CARD_REVEAL,
  clampCard,
  listRevealTiming,
  progressLabel,
  readerCards,
  readLabel,
  passageImages,
  readerLayout,
} from './reader';

const ref = { book: 'LUK', chapter: 15, verse: 1, endVerse: 7, label: 'Luke 15' };

describe('reader', () => {
  it('has one card per passage and a final card', () => {
    const cards = readerCards({
      passages: [
        { key: 'p1', text: 'a', image: null, alt: null },
        { key: 'p2', text: 'b', image: 'p2.jpg', alt: 'x' },
      ],
    });
    expect(cards.map((c) => c.key)).toEqual(['p1', 'p2', 'end']);
    expect(cards[1]).toMatchObject({ kind: 'passage', number: 2 });
  });

  it('labels progress', () => {
    expect(progressLabel(2, 9)).toBe('3 of 9');
  });

  it('clamps the card index', () => {
    expect(clampCard(-1, 5)).toBe(0);
    expect(clampCard(9, 5)).toBe(4);
  });

  it('swipes on phones, adds buttons on web, and pages for large text and screen readers', () => {
    expect(readerLayout({ screenReader: false, fontScale: 1, web: false })).toBe('swipe');
    expect(readerLayout({ screenReader: false, fontScale: 1.3, web: false })).toBe('swipe');
    expect(readerLayout({ screenReader: false, fontScale: 1, web: true })).toBe('swipeWithButtons');
    // A browser always reports a screen reader: that alone doesn't page on web.
    expect(readerLayout({ screenReader: true, fontScale: 1, web: true })).toBe('swipeWithButtons');
    expect(readerLayout({ screenReader: true, fontScale: 1, web: false })).toBe('paged');
    expect(readerLayout({ screenReader: false, fontScale: 1.5, web: false })).toBe('paged');
    expect(readerLayout({ screenReader: false, fontScale: 3.12, web: true })).toBe('paged');
  });

  it('lists the passage pictures to load early', () => {
    expect(
      passageImages({
        passages: [
          { key: 'p1', text: 'a', image: null, alt: null },
          { key: 'p5', text: 'b', image: 'p5.jpg', alt: 'x' },
        ],
      })
    ).toEqual(['p5.jpg']);
  });

  it('opens the Bible reader at the verses', () => {
    expect(readLabel(ref)).toBe('Read Luke 15');
    expect(bibleHref(ref)).toEqual({
      pathname: '/read/[book]/[chapter]',
      params: { book: 'LUK', chapter: '15', verse: '1', end: '7' },
    });
  });

  it('reveals each card within a second, and only fades with Reduce Motion', () => {
    for (const t of Object.values(CARD_REVEAL)) expect(t.delayMs + t.durationMs).toBeLessThanOrEqual(1000);
    for (const t of Object.values(revealTimings(CARD_REVEAL, 'reduced'))) expect(t).toMatchObject({ rise: 0, zoomFrom: 1 });
  });

  it('staggers the list a little, then stops', () => {
    expect(listRevealTiming(0).delayMs).toBe(0);
    expect(listRevealTiming(2).delayMs).toBe(160);
    expect(listRevealTiming(20).delayMs).toBe(320);
  });
});
