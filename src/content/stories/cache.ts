import type { StorySummary, StoryTeaser } from './types';
import { teaserState } from './visibility';

// When to refresh the Stories tab, and what to download or forget. The phone
// keeps the list (with the next story's title and time) and the text of every
// released story; never anything else of an unreleased story.

/** Opening the tab refreshes only if the last refresh is at least this old. */
export const REFRESH_AFTER_MS = 10 * 60_000;
/** After the unlock moment, wait this long (the phone's clock may run fast). */
export const UNLOCK_GRACE_MS = 5_000;
/** If the story still isn't out after the unlock moment, try again this often. */
export const UNLOCK_RETRY_MS = 60_000;
/** Timers are re-planned at least this often (a phone can sleep for days). */
export const MAX_TIMER_MS = 6 * 3_600_000;

export type RefreshTrigger = 'open' | 'pull' | 'foreground' | 'unlock';

/** Opening the tab waits 10 minutes between refreshes; the others always refresh. */
export function shouldRefresh(trigger: RefreshTrigger, lastRefreshAt: number | null, now: number): boolean {
  if (trigger !== 'open') return true;
  return lastRefreshAt === null || now - lastRefreshAt >= REFRESH_AFTER_MS || now < lastRefreshAt;
}

/**
 * Which stories' text to download (new, or a newer version) and which to
 * forget (withdrawn: no longer in the released list).
 */
export function planDownloads(
  released: readonly Pick<StorySummary, 'slug' | 'version'>[],
  stored: Readonly<Record<string, number>>
): { download: string[]; remove: string[] } {
  const live = new Map(released.map((s) => [s.slug, s.version]));
  const download = released.filter((s) => stored[s.slug] !== s.version).map((s) => s.slug);
  const remove = Object.keys(stored).filter((slug) => !live.has(slug));
  return { download, remove };
}

/** A saved story's text is current when its version matches the list's. */
export function isStoryCurrent(saved: { version: number } | null, summary: { version: number } | undefined): boolean {
  return !!saved && (!summary || saved.version === summary.version);
}

/**
 * How long until the list should refresh by itself for the next story: just
 * after its unlock moment, then every minute while it is "Unlocking…".
 * Null when there is nothing to wait for.
 */
export function unlockRefreshDelay(
  teaser: StoryTeaser | null,
  released: readonly StorySummary[],
  now: number
): number | null {
  const state = teaserState(teaser, released, now);
  if (state.kind === 'none') return null;
  if (state.kind === 'unlocking') return UNLOCK_RETRY_MS;
  return Math.min(state.teaser.releaseAt - now + UNLOCK_GRACE_MS, MAX_TIMER_MS);
}
