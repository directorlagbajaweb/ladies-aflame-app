import { StyleSheet, View } from 'react-native';

import { COLORS, RADIUS, STORIES } from '@/constants/theme';
import { progressLabel } from '@/content/stories/reader';

/**
 * The reader's progress: one segment per card, lit up to the current one.
 * Screen readers hear "3 of 9". Not tappable.
 */
export function StoryProgress({ index, count }: { index: number; count: number }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={progressLabel(index, count)}
      accessibilityValue={{ min: 1, max: count, now: index + 1, text: progressLabel(index, count) }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.segment, i <= index && styles.lit]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: STORIES.progressGap,
  },
  segment: {
    flex: 1,
    height: STORIES.progressHeight,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.dotInactive,
  },
  lit: {
    backgroundColor: COLORS.text,
  },
});
