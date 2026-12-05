import AsyncStorage from '@react-native-async-storage/async-storage';

import { summary } from '@/content/stories/testFixtures';
import type { Story, StoryTeaser } from '@/content/stories/types';
import { fetchNext, fetchReleased, fetchStats, fetchStories } from '@/services/storiesApi';
import { loadIndex, loadSavedStory, refreshStories, saveCounts, saveStory } from '@/services/storiesCache';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/services/storiesApi', () => ({
  fetchReleased: jest.fn(),
  fetchNext: jest.fn(),
  fetchStories: jest.fn(),
  fetchStats: jest.fn(),
}));

const released = jest.mocked(fetchReleased);
const next = jest.mocked(fetchNext);
const full = jest.mocked(fetchStories);
const stats = jest.mocked(fetchStats);

const story = (slug: string, version = 1): Story => ({
  ...summary(slug, Date.parse('2026-12-04T04:00:00Z'), version),
  passages: [{ key: 'p1', text: `Text of ${slug} v${version}`, image: null, alt: null }],
});
const teaser: StoryTeaser = {
  slug: 'test-sower',
  title: 'Test: The sower',
  coverAlt: 'A field.',
  releaseDate: '2026-12-07',
  releaseAt: Date.parse('2026-12-07T04:00:00Z'),
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  full.mockImplementation(async (slugs) => slugs.map((s) => story(s, s === 'b' ? 2 : 1)));
  stats.mockResolvedValue({});
});

describe('refreshStories', () => {
  it('saves the list, the teaser and every released story’s text', async () => {
    released.mockResolvedValue([summary('a', 2), summary('b', 1, 2)]);
    next.mockResolvedValue(teaser);
    const index = await refreshStories(() => 1000);
    expect(index.refreshedAt).toBe(1000);
    expect(index.saved).toEqual({ a: 1, b: 2 });
    expect((await loadSavedStory('a'))?.passages[0].text).toBe('Text of a v1');
    expect((await loadIndex())?.next).toEqual(teaser);
  });

  it('never saves anything of the next story but its title, cover text and time', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(teaser);
    await refreshStories();
    expect(full).toHaveBeenCalledWith(['a']);
    expect(await loadSavedStory('test-sower')).toBeNull();
    const keys = await AsyncStorage.getAllKeys();
    expect(keys.some((k) => k.endsWith('test-sower'))).toBe(false);
  });

  it('downloads only new or changed stories, and forgets withdrawn ones', async () => {
    released.mockResolvedValue([summary('a', 2), summary('gone', 1)]);
    next.mockResolvedValue(null);
    await refreshStories();
    full.mockClear();
    released.mockResolvedValue([summary('a', 2), summary('b', 3, 2)]);
    const index = await refreshStories();
    expect(full).toHaveBeenCalledWith(['b']);
    expect(index.saved).toEqual({ a: 1, b: 2 });
    expect(await loadSavedStory('gone')).toBeNull();
  });

  it('keeps the saved list when offline', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(null);
    await refreshStories(() => 5);
    released.mockRejectedValue(new Error('offline'));
    await expect(refreshStories()).rejects.toThrow('offline');
    expect((await loadIndex())?.refreshedAt).toBe(5);
  });

  it('shares one refresh between calls made at the same time', async () => {
    released.mockResolvedValue([]);
    next.mockResolvedValue(null);
    await Promise.all([refreshStories(), refreshStories()]);
    expect(released).toHaveBeenCalledTimes(1);
  });
});

describe('saveStory', () => {
  it('records a story opened before the list had its text', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(null);
    full.mockResolvedValue([]);
    await refreshStories();
    await saveStory(story('a', 1));
    expect((await loadIndex())?.saved).toEqual({ a: 1 });
  });
});

describe('errors', () => {
  it('reports a server error as a server problem, not offline', async () => {
    const { StoriesRequestError, errorKind } = jest.requireActual('@/services/storiesApi');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const denied = new StoriesRequestError('list', {
      status: 401,
      error: { code: '42501', message: 'permission denied for table stories' },
    });
    const offline = new StoriesRequestError('list', { status: 0, error: { code: '', message: 'TypeError: Network request failed' } });
    expect(errorKind(denied)).toBe('server');
    expect(errorKind(offline)).toBe('offline');
    expect(errorKind(new Error('anything else'))).toBe('server');
    expect(denied.message).toBe('list: HTTP 401 · 42501 · permission denied for table stories');
    // Logged in development, with the code and message only.
    expect(warn).toHaveBeenCalledWith('Stories: list: HTTP 401 · 42501 · permission denied for table stories');
    warn.mockRestore();
  });
});

describe('reaction counts', () => {
  it('saves the counts with the list, by slug', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(null);
    stats.mockResolvedValue({ 'id-a': { hearts: 3, prayers: 0, flames: 1 }, 'id-gone': { hearts: 9, prayers: 9, flames: 9 } });
    const index = await refreshStories();
    expect(index.counts).toEqual({ a: { hearts: 3, prayers: 0, flames: 1 } });
  });

  it('keeps the last counts if story_stats fails, and still refreshes the list', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(null);
    stats.mockResolvedValue({ 'id-a': { hearts: 3, prayers: 0, flames: 1 } });
    await refreshStories();
    stats.mockRejectedValue(new Error('denied'));
    const index = await refreshStories(() => 99);
    expect(index.refreshedAt).toBe(99);
    expect(index.counts.a).toEqual({ hearts: 3, prayers: 0, flames: 1 });
  });

  it('keeps counts changed in the reader', async () => {
    released.mockResolvedValue([summary('a', 2)]);
    next.mockResolvedValue(null);
    await refreshStories();
    await saveCounts('a', { hearts: 1, prayers: 0, flames: 0 });
    expect((await loadIndex())?.counts.a).toEqual({ hearts: 1, prayers: 0, flames: 0 });
    // Not for a story that isn't in the list.
    await saveCounts('unknown', { hearts: 1, prayers: 0, flames: 0 });
    expect((await loadIndex())?.counts.unknown).toBeUndefined();
  });
});
