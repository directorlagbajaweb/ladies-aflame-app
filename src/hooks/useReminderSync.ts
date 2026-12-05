import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncSavedReminders } from '@/services/reminderControl';

/**
 * Keeps the daily reminders' 30-day window rolling: re-plans when the app
 * starts and every time it returns to the foreground.
 */
export function useReminderSync(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    syncSavedReminders().catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncSavedReminders().catch(() => {});
    });
    return () => subscription.remove();
  }, [ready]);
}
