import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import {
  currentStreak,
  loadDoneDays,
  subscribeStreak,
  toDateKey,
  weekOf,
  type DateKey,
} from '@/services/streak';

/**
 * The streak for Home and Profile. Reloads every time the screen comes
 * into focus, so it picks up a visit to Prayer or Read and a new day starting,
 * and whenever the saved days change while it's shown (a sign-in merge, or the
 * wipe after Delete account).
 */
export function useStreak() {
  const [state, setState] = useState<{ today: DateKey; done: DateKey[]; loaded: boolean }>(
    () => ({ today: toDateKey(new Date()), done: [], loaded: false })
  );

  const reload = useCallback(() => {
    let active = true;
    const today = toDateKey(new Date());
    loadDoneDays().then((done) => {
      if (active) setState({ today, done, loaded: true });
    });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(reload);

  useEffect(() => {
    let cancel: (() => void) | undefined;
    const unsubscribe = subscribeStreak(() => {
      cancel?.();
      cancel = reload();
    });
    return () => {
      cancel?.();
      unsubscribe();
    };
  }, [reload]);

  return {
    current: currentStreak(state.done, state.today),
    /** False until the saved days have been read the first time. */
    loaded: state.loaded,
    week: weekOf(state.today, state.done),
  };
}
