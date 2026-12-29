import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { CARD_PILL, COLORS, RADIUS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

type Props = {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
};

/** A quiet pink outlined pill for the white verse cards: Save and Share. */
export function CardPill({ icon, label, accessibilityLabel, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} size={CARD_PILL.iconSize} color={COLORS.accentOnLight} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TAP_TARGET,
    paddingHorizontal: CARD_PILL.paddingX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: CARD_PILL.gap,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.accentOnLight,
  },
  pressed: {
    backgroundColor: COLORS.whitePressed,
  },
  label: {
    ...TYPE_ROLES.label,
    color: COLORS.accentOnLight,
  },
});
