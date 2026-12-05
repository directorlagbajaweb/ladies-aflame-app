import { useEffect } from 'react';
import { useRouter, type Href } from 'expo-router';

import { subscribeToReminderTaps } from '@/services/notifications';

/**
 * A tapped daily reminder opens the Read screen, over Home, whether the app
 * was closed, in the background or open. Each tap is handled once. Pass
 * `ready` once the navigator is on screen.
 */
export function useNotificationTaps(ready: boolean): void {
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    // Next tick: on a cold start the navigator mounts in this same commit.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeToReminderTaps((route) => {
      timer = setTimeout(() => router.push(route as Href), 0);
    });
    return () => {
      unsubscribe();
      if (timer !== null) clearTimeout(timer);
    };
  }, [ready, router]);
}
