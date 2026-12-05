import { countdownLabel, UNLOCKING_LABEL, type UtcOffset } from './countdown';
import type { StorySummary, StoryTeaser } from './types';

// What the Stories tab shows. Supabase only ever returns released stories
// (the "Read released stories" rule) and the next story's title and time
// (next_story()); these only order and tidy what came back.

/** Newest first (by unlock moment, then slug, so launch day keeps its order); one per slug. */
export function storiesForList(stories: readonly StorySummary[]): StorySummary[] {
  const seen = new Set<string>();
  return [...stories]
    .sort((a, b) => b.releaseAt - a.releaseAt || a.slug.localeCompare(b.slug))
    .filter((s) => (seen.has(s.slug) ? false : (seen.add(s.slug), true)));
}

export type TeaserState =
  | { kind: 'none' }
  /** Counting down: show the locked card with its wording. */
  | { kind: 'counting'; teaser: StoryTeaser; label: string }
  /** The time has passed but the list hasn't refreshed yet. */
  | { kind: 'unlocking'; teaser: StoryTeaser; label: string };

/**
 * The locked card: none when there is no next story, or once it is among the
 * released ones (after a refresh); otherwise counting down, or unlocking.
 */
export function teaserState(
  teaser: StoryTeaser | null,
  released: readonly StorySummary[],
  now: number,
  offset?: UtcOffset
): TeaserState {
  if (!teaser || released.some((s) => s.slug === teaser.slug)) return { kind: 'none' };
  if (now >= teaser.releaseAt) return { kind: 'unlocking', teaser, label: UNLOCKING_LABEL };
  return { kind: 'counting', teaser, label: countdownLabel(now, teaser.releaseAt, offset) };
}

/** What screen readers hear for the locked card: it isn't a button. */
export function teaserA11yLabel(title: string, label: string): string {
  return `Next story, locked: ${title}. ${label}.`;
}

/** A story card's label: "The lost sheep, Luke 15:1–7, Monday 4 January". */
export function storyCardA11yLabel(story: Pick<StorySummary, 'title' | 'referenceLabel'>, date: string): string {
  return `${story.title}, ${story.referenceLabel}, ${date}`;
}
