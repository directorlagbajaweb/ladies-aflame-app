import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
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
  /**
   * primary: the accent button people should want to tap. secondary: quiet,
   * in the card colours. danger: red with a white label, for a step that
   * can't be undone (Delete account), on white.
   */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Development gallery only: shows the pressed look. */
  showPressed?: boolean;
  /**
   * Working (sending, checking): a spinner in place of the label, at the same
   * size, and no second tap. Screen readers hear the label and "busy".
   */
  loading?: boolean;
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
  loading = false,
  style,
  accessibilityState,
  ...pressable
}: Props) {
  const primary = variant === 'primary';
  const danger = variant === 'danger';
  const look = danger ? styles.danger : primary ? styles.primary : styles.secondary;
  const pressedLook = danger ? styles.dangerPressed : primary ? styles.primaryPressed : styles.secondaryPressed;
  const labelLook = danger ? styles.dangerLabel : primary ? styles.primaryLabel : styles.secondaryLabel;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...pressable}
      accessibilityState={{
        ...accessibilityState,
        disabled: !!disabled,
        busy: loading || !!accessibilityState?.busy,
      }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        look,
        (pressed || showPressed) && !disabled && pressedLook,
        disabled && styles.disabled,
        style,
      ]}
    >
      {/* The label stays (hidden) while loading, so the button keeps its size. */}
      <Text
        style={[styles.label, labelLook, loading && styles.hidden]}
      >
        {label}
      </Text>
      {loading && (
        <View style={styles.spinner} pointerEvents="none">
          <ActivityIndicator color={danger ? COLORS.white : primary ? COLORS.onAccent : COLORS.text} />
        </View>
      )}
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
  danger: {
    backgroundColor: COLORS.errorOnLight,
  },
  dangerPressed: {
    backgroundColor: COLORS.dangerPressed,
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
  hidden: {
    opacity: 0,
  },
  spinner: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    color: COLORS.onAccent,
  },
  secondaryLabel: {
    color: COLORS.text,
  },
  dangerLabel: {
    color: COLORS.white,
  },
});
