import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { DEVOTIONALS, getDevotional, type Devotional } from '@/content/devotionals';
import { createDayClock, dayNumberFor, type DayClock } from '@/content/devotionals/today';
import { toDateKey, type DateKey } from '@/services/streak';

/**
 * Today's date and devotional. Re-reads the date when the screen comes into
 * focus, when the app returns to the foreground, and one second after each
 * local midnight while the app stays open. The midnight timer is cleared on
 * unmount. `day` and `devotional` follow the local date `dateKey`.
 */
export function useToday(): {
  dateKey: DateKey;
  day: number;
  devotional: Devotional;
} {
  const [dateKey, setDateKey] = useState<DateKey>(() => toDateKey(new Date()));
  const firstKey = useRef(dateKey);
  const clock = useRef<DayClock | null>(null);

  useEffect(() => {
    const dayClock = createDayClock({ onChange: setDateKey, initialKey: firstKey.current });
    clock.current = dayClock;
    // Timers do not run while the app is in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') dayClock.check();
    });
    return () => {
      subscription.remove();
      dayClock.stop();
      clock.current = null;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      clock.current?.check();
    }, [])
  );

  // dayNumberFor always gives 1 to 365; Day 1 is only a safety net.
  const devotional = getDevotional(dayNumberFor(dateKey)) ?? DEVOTIONALS[0];

  return { dateKey, day: devotional.day, devotional };
}
