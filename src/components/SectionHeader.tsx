import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BLOCK, COLORS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

type Props = {
  title: string;
  /** "See all", for example. Shown only with onAction. */
  actionLabel?: string;
  onAction?: () => void;
  /** What the link does, for screen readers, when the label alone doesn't say. */
  actionAccessibilityLabel?: string;
  /** Development gallery only: shows the link's pressed look. */
  showPressed?: boolean;
};

/**
 * A white heading on the left and an accent link on the right. With large
 * text the link wraps under the heading instead of squeezing it.
 */
export function SectionHeader({
  title,
  actionLabel,
  onAction,
  actionAccessibilityLabel,
  showPressed,
}: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={actionAccessibilityLabel ?? actionLabel}
          onPress={onAction}
          style={styles.action}
        >
          {({ pressed }) => (
            <Text style={[styles.actionText, (pressed || showPressed) && styles.actionPressed]}>
              {actionLabel}
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: BLOCK.sectionHeaderGap,
  },
  title: {
    ...TYPE_ROLES.h3,
    flexShrink: 1,
    color: COLORS.text,
  },
  // The whole 44pt area is the tap target, not just the text.
  action: {
    minHeight: TAP_TARGET,
    minWidth: TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionText: {
    ...TYPE_ROLES.label,
    color: COLORS.accent,
  },
  actionPressed: {
    color: COLORS.accentPressed,
  },
});
