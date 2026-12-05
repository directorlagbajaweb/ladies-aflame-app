import { StyleSheet, View } from 'react-native';

import { BLOCK, COLORS } from '@/constants/theme';
import { pageDotsLabel } from '@/utils/labels';

type Props = {
  count: number;
  /** The current page, from 0. */
  index: number;
};

/**
 * Page dots: the current page is an elongated accent pill, the others grey
 * dots (3:1 on the base). Not tappable; screen readers hear "Page 2 of 3".
 * Static, so there is nothing to change for Reduce Motion.
 */
export function PageDots({ count, index }: Props) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={pageDotsLabel(index, count)}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i === index && styles.current]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BLOCK.dotGap,
  },
  dot: {
    width: BLOCK.dot,
    height: BLOCK.dot,
    borderRadius: BLOCK.dot / 2,
    backgroundColor: COLORS.dotInactive,
  },
  current: {
    width: BLOCK.dotActiveWidth,
    backgroundColor: COLORS.accent,
  },
});
