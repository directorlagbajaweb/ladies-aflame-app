import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import {
  currentStreak,
  loadDoneDays,
  toDateKey,
  weekOf,
  type DateKey,
} from '@/services/streak';

/**
 * The prayer streak for Home and Profile. Reloads every time the screen comes
 * into focus, so it picks up a visit to Prayer and a new day starting.
 */
export function useStreak() {
  const [state, setState] = useState<{ today: DateKey; done: DateKey[] }>(() => ({
    today: toDateKey(new Date()),
    done: [],
  }));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const today = toDateKey(new Date());
      loadDoneDays().then((done) => {
        if (active) setState({ today, done });
      });
      return () => {
        active = false;
      };
    }, [])
  );

  return {
    current: currentStreak(state.done, state.today),
    week: weekOf(state.today, state.done),
  };
}
