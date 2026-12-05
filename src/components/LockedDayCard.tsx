import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/Icon';
import { COLORS, HOME, RADIUS, SPACE, TYPE_ROLES } from '@/constants/theme';
import { LOCKED_DAY_LABEL } from '@/content/devotionals/carousel';

/**
 * Tomorrow, locked until midnight. It takes no day and no content, so it can
 * never show anything of tomorrow's devotional (see carousel.ts). Not a
 * button: screen readers hear a fixed sentence.
 */
export function LockedDayCard({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]} accessible accessibilityLabel={LOCKED_DAY_LABEL}>
      <Icon name="lock" size={HOME.lockIconSize} color={COLORS.muted} />
      <Text style={styles.title}>Tomorrow</Text>
      <Text style={styles.line}>Unlocks at midnight</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: HOME.cardPadding,
    gap: SPACE.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.verseCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  title: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
    textAlign: 'center',
  },
  line: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
