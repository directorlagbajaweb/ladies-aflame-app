import { useCallback, useEffect, useState } from 'react';

import { isStoryCurrent } from '@/content/stories/cache';
import type { Story } from '@/content/stories/types';
import { errorKind, fetchStory } from '@/services/storiesApi';
import { loadIndex, loadSavedStory, saveStory } from '@/services/storiesCache';
import { isSupabaseConfigured } from '@/services/supabase';

export type StoryState =
  | { status: 'loading' }
  | { status: 'ready'; story: Story }
  /** Not released, withdrawn, or no such story. */
  | { status: 'missing' }
  /** Not saved on the phone, and the phone is offline. */
  | { status: 'offline' }
  /** Not saved on the phone, and Supabase answered with an error (not a connection problem). */
  | { status: 'error' }
  | { status: 'unavailable' };

/**
 * One story for the reader: the saved text if it is current (so it opens
 * offline), otherwise downloaded and saved. A saved but older version is
 * still shown when the phone is offline.
 */
export function useStory(slug: string | undefined): { state: StoryState; retry: () => void } {
  const [state, setState] = useState<StoryState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const set = (s: StoryState) => active && setState(s);
    (async () => {
      if (!slug) return set({ status: 'missing' });
      const [saved, index] = await Promise.all([loadSavedStory(slug), loadIndex()]);
      const summary = index?.stories.find((s) => s.slug === slug);
      if (saved && isStoryCurrent(saved, summary)) return set({ status: 'ready', story: saved });
      if (!isSupabaseConfigured) return set(saved ? { status: 'ready', story: saved } : { status: 'unavailable' });
      try {
        const story = await fetchStory(slug);
        if (!story) return set({ status: 'missing' });
        await saveStory(story);
        set({ status: 'ready', story });
      } catch (e) {
        set(saved ? { status: 'ready', story: saved } : { status: errorKind(e) === 'offline' ? 'offline' : 'error' });
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
