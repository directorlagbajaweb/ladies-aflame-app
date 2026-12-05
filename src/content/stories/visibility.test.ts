import { summary } from './testFixtures';
import type { StoryTeaser } from './types';
import { storiesForList, storyCardA11yLabel, teaserA11yLabel, teaserState } from './visibility';

const T = Date.parse('2027-01-04T04:00:00Z');
const teaser: StoryTeaser = { slug: 'next', title: 'The sower', coverAlt: 'A field.', releaseDate: '2027-01-04', releaseAt: T };

describe('storiesForList', () => {
  it('puts the newest first, and launch day in reverse order', () => {
    const list = storiesForList([summary('a', 1000), summary('c', 3000), summary('b', 2000)]);
    expect(list.map((s) => s.slug)).toEqual(['c', 'b', 'a']);
  });

  it('keeps one card per slug', () => {
    expect(storiesForList([summary('a', 1000), summary('a', 1000)])).toHaveLength(1);
  });
});

describe('teaserState', () => {
  it('is none without a next story', () => {
    expect(teaserState(null, [], T)).toEqual({ kind: 'none' });
  });

  it('counts down before the unlock', () => {
    const s = teaserState(teaser, [], T - 2 * 3_600_000, () => 60);
    expect(s).toEqual({ kind: 'counting', teaser, label: 'Unlocks this morning' });
  });

  it('is unlocking after the time, until the list has it', () => {
    expect(teaserState(teaser, [], T + 1).kind).toBe('unlocking');
    expect(teaserState(teaser, [summary('next', T)], T + 1)).toEqual({ kind: 'none' });
  });
});

describe('labels', () => {
  it('reads the locked card as one sentence', () => {
    expect(teaserA11yLabel('The sower', 'Unlocks in 2 days')).toBe('Next story, locked: The sower. Unlocks in 2 days.');
  });

  it('reads a story card', () => {
    expect(storyCardA11yLabel({ title: 'The lost sheep', referenceLabel: 'Luke 15:1–7' }, 'Friday 4 December')).toBe(
      'The lost sheep, Luke 15:1–7, Friday 4 December'
    );
  });
});
