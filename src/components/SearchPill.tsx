import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/Icon';
import { BLOCK, COLORS, FIELD, RADIUS, SPACE, TYPE_ROLES } from '@/constants/theme';

type Props = {
  /** Shown in the pill and read by screen readers: "Search the Bible". */
  label: string;
  onPress: () => void;
  /** Development gallery only: shows the pressed look. */
  showPressed?: boolean;
};

/** A dark translucent pill with a search icon. A button that opens search. */
export function SearchPill({ label, onPress, showPressed }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, (pressed || showPressed) && styles.pressed]}
    >
      <Icon name="search" size={BLOCK.searchIconSize} color={COLORS.muted} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: BLOCK.searchPillHeight,
    paddingHorizontal: BLOCK.searchPaddingX,
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: BLOCK.searchIconGap,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: FIELD.border,
    backgroundColor: FIELD.fill,
  },
  pressed: {
    backgroundColor: FIELD.fillPressed,
  },
  label: {
    ...TYPE_ROLES.body,
    flexShrink: 1,
    color: COLORS.muted,
  },
});
