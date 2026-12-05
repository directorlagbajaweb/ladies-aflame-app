import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { BLOCK, BOX_SHADOW, COLORS, DISABLED_OPACITY } from '@/constants/theme';

type Props = {
  /** Required: the button has no text. "Next", for example. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: IconName;
  /** Development gallery only: shows the pressed look. */
  showPressed?: boolean;
};

/** The round 72pt accent button with a white arrow (3.4:1 on the accent, over 3:1 for icons). */
export function RoundArrowButton({
  accessibilityLabel,
  onPress,
  disabled,
  icon = 'arrow',
  showPressed,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (pressed || showPressed) && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon
        name={icon}
        size={BLOCK.roundIconSize}
        strokeWidth={BLOCK.roundIconStroke}
        color={COLORS.white}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BLOCK.roundButton,
    height: BLOCK.roundButton,
    borderRadius: BLOCK.roundButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    boxShadow: BOX_SHADOW.accentGlow,
  },
  pressed: {
    backgroundColor: COLORS.accentPressed,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
    boxShadow: 'none',
  },
});
