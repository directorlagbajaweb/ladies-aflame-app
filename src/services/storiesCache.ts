import AsyncStorage from '@react-native-async-storage/async-storage';

import { planDownloads } from '@/content/stories/cache';
import { parseIndex, parseStory, type StoriesIndex } from '@/content/stories/parse';
import type { ReactionCounts } from '@/content/stories/reactions';
import type { Story } from '@/content/stories/types';
import { fetchNext, fetchReleased, fetchStats, fetchStories } from '@/services/storiesApi';

/*
 * The Stories tab on the phone, so it works offline: the list (released
 * stories without their text, plus the next story's title, cover description
 * and time) under one key, and each released story's text under its own key
 * with its version. Nothing else of an unreleased story is ever saved.
 * Pictures are kept by expo-image's disk cache (storyArt.ts).
 */

const INDEX_KEY = 'ladiesaflame.stories.index';
const STORY_PREFIX = 'ladiesaflame.stories.story.';

export async function loadIndex(): Promise<StoriesIndex | null> {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    return raw ? parseIndex(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function loadSavedStory(slug: string): Promise<Story | null> {
  try {
    const raw = await AsyncStorage.getItem(STORY_PREFIX + slug);
    return raw ? parseStory(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Saves one story's text (opened before the list had it) and records it in the index. */
export async function saveStory(story: Story): Promise<void> {
  try {
    await AsyncStorage.setItem(STORY_PREFIX + story.slug, JSON.stringify(story));
    const index = await loadIndex();
    if (index && index.stories.some((s) => s.slug === story.slug)) {
      await AsyncStorage.setItem(
        INDEX_KEY,
        JSON.stringify({ ...index, saved: { ...index.saved, [story.slug]: story.version } } satisfies StoriesIndex)
      );
    }
  } catch {
    // Only a cache: the story is read from Supabase again next time.
  }
}

let inFlight: Promise<StoriesIndex> | null = null;

/**
 * Fetches the list and the next story, downloads the text of every new or
 * changed story, forgets withdrawn ones, and saves it all. Throws if offline
 * (the saved list stays as it was). Calls made while one runs share it.
 */
export function refreshStories(now: () => number = Date.now): Promise<StoriesIndex> {
  inFlight ??= doRefresh(now).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function doRefresh(now: () => number): Promise<StoriesIndex> {
  const [released, next, stats] = await Promise.all([
    fetchReleased(),
    fetchNext(),
    // The counts are extra: if they fail, the list still refreshes and keeps the last counts.
    fetchStats().catch(() => null),
  ]);
  const previous = await loadIndex();
  const saved = { ...(previous?.saved ?? {}) };
  const plan = planDownloads(released, saved);

  if (plan.download.length > 0) {
    const stories = await fetchStories(plan.download);
    await AsyncStorage.multiSet(stories.map((s) => [STORY_PREFIX + s.slug, JSON.stringify(s)]));
    for (const s of stories) saved[s.slug] = s.version;
  }
  if (plan.remove.length > 0) {
    await AsyncStorage.multiRemove(plan.remove.map((slug) => STORY_PREFIX + slug));
    for (const slug of plan.remove) delete saved[slug];
  }

  const counts: Record<string, ReactionCounts> = {};
  for (const s of released) {
    const c = stats ? stats[s.id] : previous?.counts[s.slug];
    if (c) counts[s.slug] = c;
  }
  const index: StoriesIndex = { refreshedAt: now(), stories: released, next, saved, counts };
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index));
  return index;
}

/** One story's counts changed (a reaction, or the reader read them): keep them for the list and offline. */
export async function saveCounts(slug: string, counts: ReactionCounts): Promise<void> {
  try {
    const index = await loadIndex();
    if (!index || !index.stories.some((s) => s.slug === slug)) return;
    await AsyncStorage.setItem(INDEX_KEY, JSON.stringify({ ...index, counts: { ...index.counts, [slug]: counts } } satisfies StoriesIndex));
  } catch {
    // Only a cache.
  }
}
