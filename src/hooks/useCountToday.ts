import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';

import { useOptionalAuth } from '@/context/AuthContext';
import { getPreviewDay } from '@/dev/dayPreview';
import { countTodayAndSync } from '@/services/streakSync';

/**
 * Counts today for the streak each time the screen comes into focus. Used by
 * Prayer and Read. Always the real date; nothing is written or sent while a
 * development preview day is active (see countToday). Signed in, a newly
 * counted day is sent to the account straight away, or queued if that fails.
 */
export function useCountToday(): void {
  const auth = useOptionalAuth();
  const userId = auth?.status === 'signedIn' ? auth.userId : null;
  useFocusEffect(
    useCallback(() => {
      countTodayAndSync(getPreviewDay(), userId).catch(() => {});
    }, [userId])
  );
}
