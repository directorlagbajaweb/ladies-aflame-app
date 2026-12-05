import {
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {
  BLOCK,
  BOX_SHADOW,
  BUTTON,
  COLORS,
  DISABLED_OPACITY,
  RADIUS,
  TYPE_ROLES,
} from '@/constants/theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  /** primary: the accent button people should want to tap. secondary: quiet, in the card colours. */
  variant?: 'primary' | 'secondary';
  /** Development gallery only: shows the pressed look. */
  showPressed?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * The main pill button. Primary is accent with a dark berry label (white on
 * the accent is only 3.4:1) and a soft pink glow; secondary is the card
 * surface with a thin edge and a white label. At least 52pt tall, and it grows with large text.
 */
export function PillButton({
  label,
  variant = 'primary',
  disabled,
  showPressed,
  style,
  ...pressable
}: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      {...pressable}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        (pressed || showPressed) && !disabled && (primary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={[styles.label, primary ? styles.primaryLabel : styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: BLOCK.pillButtonPaddingX,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  primary: {
    backgroundColor: COLORS.accent,
    boxShadow: BOX_SHADOW.accentGlow,
  },
  primaryPressed: {
    backgroundColor: COLORS.accentPressed,
  },
  secondary: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
  },
  secondaryPressed: {
    backgroundColor: COLORS.raised,
  },
  // Dimmed, and no glow: nothing to want to tap.
  disabled: {
    opacity: DISABLED_OPACITY,
    boxShadow: 'none',
  },
  label: {
    ...TYPE_ROLES.label,
    // Labels that wrap with large text stay centred.
    textAlign: 'center',
  },
  primaryLabel: {
    color: COLORS.onAccent,
  },
  secondaryLabel: {
    color: COLORS.text,
  },
});
