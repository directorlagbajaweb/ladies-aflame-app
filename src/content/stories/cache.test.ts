import { isStoryCurrent, planDownloads, REFRESH_AFTER_MS, shouldRefresh, unlockRefreshDelay, UNLOCK_GRACE_MS, UNLOCK_RETRY_MS, MAX_TIMER_MS } from './cache';
import type { StoryTeaser } from './types';
import { summary } from './testFixtures';

const NOW = Date.parse('2027-01-03T12:00:00Z');

describe('shouldRefresh', () => {
  it('refreshes on opening the tab only after 10 minutes', () => {
    expect(shouldRefresh('open', null, NOW)).toBe(true);
    expect(shouldRefresh('open', NOW - REFRESH_AFTER_MS + 1, NOW)).toBe(false);
    expect(shouldRefresh('open', NOW - REFRESH_AFTER_MS, NOW)).toBe(true);
  });

  it('refreshes if the clock went backwards', () => {
    expect(shouldRefresh('open', NOW + 60_000, NOW)).toBe(true);
  });

  it('always refreshes on pull, foreground and unlock', () => {
    for (const t of ['pull', 'foreground', 'unlock'] as const) expect(shouldRefresh(t, NOW, NOW)).toBe(true);
  });
});

describe('planDownloads', () => {
  it('downloads new and changed stories, and forgets withdrawn ones', () => {
    const plan = planDownloads(
      [summary('kept', 1, 1), summary('changed', 2, 3), summary('new', 3, 1)],
      { kept: 1, changed: 2, withdrawn: 1 }
    );
    expect(plan).toEqual({ download: ['changed', 'new'], remove: ['withdrawn'] });
  });

  it('does nothing when all is current', () => {
    expect(planDownloads([summary('a', 1, 2)], { a: 2 })).toEqual({ download: [], remove: [] });
  });
});

describe('isStoryCurrent', () => {
  it('compares versions', () => {
    expect(isStoryCurrent({ version: 2 }, { version: 2 })).toBe(true);
    expect(isStoryCurrent({ version: 1 }, { version: 2 })).toBe(false);
    expect(isStoryCurrent(null, { version: 1 })).toBe(false);
    // Not in the saved list (opened from a link): whatever is saved will do.
    expect(isStoryCurrent({ version: 1 }, undefined)).toBe(true);
  });
});

describe('unlockRefreshDelay', () => {
  const teaser = (releaseAt: number): StoryTeaser => ({ slug: 'next', title: 'Next', coverAlt: 'x', releaseDate: '2027-01-04', releaseAt });

  it('waits until just after the unlock', () => {
    expect(unlockRefreshDelay(teaser(NOW + 60_000), [], NOW)).toBe(60_000 + UNLOCK_GRACE_MS);
  });

  it('re-plans at least every 6 hours', () => {
    expect(unlockRefreshDelay(teaser(NOW + 3 * 86_400_000), [], NOW)).toBe(MAX_TIMER_MS);
  });

  it('retries every minute while unlocking', () => {
    expect(unlockRefreshDelay(teaser(NOW - 1), [], NOW)).toBe(UNLOCK_RETRY_MS);
  });

  it('stops once the story is out, or with no next story', () => {
    expect(unlockRefreshDelay(teaser(NOW - 1), [summary('next', NOW - 1)], NOW)).toBeNull();
    expect(unlockRefreshDelay(null, [], NOW)).toBeNull();
  });
});
