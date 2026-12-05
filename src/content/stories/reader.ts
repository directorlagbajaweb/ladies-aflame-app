import type { RevealTiming } from '@/content/onboarding';

import type { Story, StoryPassage, StoryRef } from './types';

// The story reader: one white card per passage, then the final card with the
// Bible references (and, from the next step, the reactions).

export type ReaderCard =
  | { kind: 'passage'; key: string; passage: StoryPassage; number: number }
  | { kind: 'end'; key: 'end' };

export function readerCards(story: Pick<Story, 'passages'>): ReaderCard[] {
  return [
    ...story.passages.map((passage, i) => ({ kind: 'passage' as const, key: passage.key, passage, number: i + 1 })),
    { kind: 'end' as const, key: 'end' as const },
  ];
}

/** The progress bar's label for screen readers: "3 of 9". */
export const progressLabel = (index: number, count: number) => `${index + 1} of ${count}`;

export const clampCard = (index: number, count: number) => Math.max(0, Math.min(index, count - 1));

/**
 * How the reader is laid out:
 * - swipe: cards side by side, swiped (the usual phone layout);
 * - swipeWithButtons: the same, with Previous and Next under the cards (web,
 *   where a mouse can't swipe);
 * - paged: one card at a time on a page that scrolls, with Previous and Next
 *   under it. For large text (from 1.5x the card and its words need the whole
 *   screen) and screen readers (whose swipe moves between items, not cards).
 */
export type ReaderLayout = 'swipe' | 'swipeWithButtons' | 'paged';

export function readerLayout(
  opts: { screenReader: boolean; fontScale: number; web: boolean },
  largeTextAt = 1.5
): ReaderLayout {
  if (opts.fontScale >= largeTextAt || (opts.screenReader && !opts.web)) return 'paged';
  return opts.web ? 'swipeWithButtons' : 'swipe';
}

/** The pictures of a story's passages (at most one), loaded as soon as it opens so they work offline. */
export function passageImages(story: Pick<Story, 'passages'>): string[] {
  return story.passages.flatMap((p) => (p.image ? [p.image] : []));
}

/** The final card's button: "Read Luke 15". */
export const readLabel = (ref: StoryRef) => `Read ${ref.label}`;

/** The Bible reader's address for a reference, highlighting its verses. */
export function bibleHref(ref: StoryRef) {
  return {
    pathname: '/read/[book]/[chapter]' as const,
    params: { book: ref.book, chapter: String(ref.chapter), verse: String(ref.verse), end: String(ref.endVerse) },
  };
}

/**
 * Each card unfolds when it comes into view, like the onboarding slides but
 * quicker: the picture fades in from a slight zoom, then the words rise.
 * Reduce Motion: a short fade only; screen readers: there at once.
 */
export type CardPart = 'image' | 'text' | 'footer';

export const CARD_REVEAL: Record<CardPart, RevealTiming> = {
  image: { delayMs: 0, durationMs: 600, rise: 0, zoomFrom: 1.04 },
  text: { delayMs: 150, durationMs: 600, rise: 12, zoomFrom: 1 },
  footer: { delayMs: 300, durationMs: 600, rise: 12, zoomFrom: 1 },
};

/** The list's cards fade up once, a little after each other (at most 4 staggered). */
export const LIST_STAGGER_MS = 80;
export const LIST_STAGGER_MAX = 4;
export const LIST_REVEAL: RevealTiming = { delayMs: 0, durationMs: 500, rise: 12, zoomFrom: 1 };

export function listRevealTiming(index: number): RevealTiming {
  return { ...LIST_REVEAL, delayMs: Math.min(index, LIST_STAGGER_MAX) * LIST_STAGGER_MS };
}
