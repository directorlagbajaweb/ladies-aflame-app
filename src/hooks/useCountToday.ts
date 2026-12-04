import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';

import { getPreviewDay } from '@/dev/dayPreview';
import { countToday } from '@/services/streak';

/**
 * Counts today for the streak each time the screen comes into focus. Used by
 * Prayer and Read. Always the real date; nothing is written while a
 * development preview day is active (see countToday).
 */
export function useCountToday(): void {
  useFocusEffect(
    useCallback(() => {
      countToday(getPreviewDay());
    }, [])
  );
}
