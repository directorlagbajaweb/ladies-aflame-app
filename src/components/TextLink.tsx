import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { ACCOUNT, COLORS, RADIUS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

type Props = {
  label: string;
  /** Plain words before the link, in the same tap area ("Already have an account?"). */
  prefix?: string;
  /** Plain words after the link, in the same tap area ("and we'll help you."). */
  suffix?: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** 'link' opens a web page; 'button' acts in the app. */
  role?: 'button' | 'link';
  /** Smaller words ("Maybe later"), still a full-size tap target. */
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A text button on the account screens' white card, in accentOnLight, at
 * least 44pt tall. Pressed, a soft tint shows behind it.
 */
export function TextLink({
  label,
  prefix,
  suffix,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  role = 'button',
  small = false,
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? [prefix, label, suffix].filter(Boolean).join(' ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}
    >
      <Text style={[styles.text, small && styles.small]}>
        {prefix && <Text style={styles.prefix}>{prefix} </Text>}
        <Text style={[styles.label, small && styles.small, disabled && styles.disabled]}>{label}</Text>
        {suffix && <Text style={styles.prefix}> {suffix}</Text>}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: TAP_TARGET,
    paddingHorizontal: ACCOUNT.linkPaddingX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  pressed: {
    backgroundColor: COLORS.whitePressed,
  },
  // Not dimmed: a waiting link ("Resend code (0:42)") stays readable, in
  // muted ink instead of the accent.
  disabled: {
    color: COLORS.inkMuted,
  },
  text: {
    ...TYPE_ROLES.body,
    textAlign: 'center',
  },
  prefix: {
    color: COLORS.ink,
  },
  label: {
    ...TYPE_ROLES.label,
    color: COLORS.accentOnLight,
  },
  // Only smaller: each part keeps its own face.
  small: {
    fontSize: TYPE_ROLES.bodySmall.fontSize,
    lineHeight: TYPE_ROLES.bodySmall.lineHeight,
  },
});
