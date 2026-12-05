import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { shouldRefresh, unlockRefreshDelay, type RefreshTrigger } from '@/content/stories/cache';
import { COUNTDOWN_TICK_MS } from '@/content/stories/countdown';
import type { StoriesIndex } from '@/content/stories/parse';
import type { FailureKind } from '@/content/stories/failure';
import { errorKind } from '@/services/storiesApi';
import { loadIndex, refreshStories } from '@/services/storiesCache';
import { isSupabaseConfigured } from '@/services/supabase';

export type StoriesState = {
  /** False in a build without Supabase settings: "Stories aren't available". */
  available: boolean;
  /** The saved list (null until loaded, or before the first successful refresh). */
  index: StoriesIndex | null;
  /** The first load: nothing saved yet and the first refresh still running. */
  loading: boolean;
  /** A pull-to-refresh is running. */
  refreshing: boolean;
  /** Why the last refresh failed: offline (no answer) or server (Supabase answered with an error); null if it worked. */
  failed: FailureKind | null;
  /** Now, updated every minute while the tab is open (for the countdown). */
  now: number;
  /** Pull-to-refresh, and "Try again". */
  refresh: () => Promise<void>;
};

/**
 * The Stories tab's list. Shows the saved list at once, then refreshes: on
 * opening the tab (if the last refresh is 10+ minutes old), on pull-to-refresh,
 * when the app comes back to the foreground, and just after the next story's
 * unlock time (then every minute until it arrives).
 */
export function useStories(): StoriesState {
  const available = isSupabaseConfigured;
  const [index, setIndex] = useState<StoriesIndex | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [running, setRunning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState<FailureKind | null>(null);
  const [now, setNow] = useState(Date.now);
  const [focused, setFocused] = useState(false);
  const indexRef = useRef<StoriesIndex | null>(null);
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  const run = useCallback(
    async (trigger: RefreshTrigger) => {
      if (!available) return;
      if (!shouldRefresh(trigger, indexRef.current?.refreshedAt ?? null, Date.now())) return;
      setRunning(true);
      if (trigger === 'pull') setRefreshing(true);
      try {
        const next = await refreshStories();
        if (!mounted.current) return;
        indexRef.current = next;
        setIndex(next);
        setFailed(null);
      } catch (e) {
        if (mounted.current) setFailed(errorKind(e));
      } finally {
        if (mounted.current) {
          setRunning(false);
          setRefreshing(false);
          setNow(Date.now());
        }
      }
    },
    [available]
  );

  // The saved list first, then (if old) a refresh.
  useEffect(() => {
    let active = true;
    loadIndex().then((saved) => {
      if (!active) return;
      indexRef.current = saved;
      setIndex(saved);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Opening the tab. Waits for the saved list, so its time is known.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setNow(Date.now());
      if (loaded) {
        // Counts changed by reacting in the reader are saved: show them now.
        loadIndex().then((saved) => {
          if (saved && mounted.current && saved.refreshedAt >= (indexRef.current?.refreshedAt ?? 0)) {
            indexRef.current = saved;
            setIndex(saved);
          }
        });
        run('open');
      }
      return () => setFocused(false);
    }, [loaded, run])
  );

  // Back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(Date.now());
        run('foreground');
      }
    });
    return () => sub.remove();
  }, [run]);

  // The countdown's wording, while the tab is open.
  useEffect(() => {
    if (!focused) return;
    const id = setInterval(() => setNow(Date.now()), COUNTDOWN_TICK_MS);
    return () => clearInterval(id);
  }, [focused]);

  // Just after the next story unlocks.
  useEffect(() => {
    if (!index) return;
    const delay = unlockRefreshDelay(index.next, index.stories, Date.now());
    if (delay === null) return;
    const id = setTimeout(() => {
      setNow(Date.now());
      run('unlock');
    }, delay);
    return () => clearTimeout(id);
  }, [index, now, run]);

  return {
    available,
    index,
    loading: available && (!loaded || (index === null && running)),
    refreshing,
    failed,
    now,
    refresh: useCallback(() => run('pull'), [run]),
  };
}
