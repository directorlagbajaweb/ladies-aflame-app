import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { ACCOUNT, COLORS, DISABLED_OPACITY, RADIUS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

type Props = {
  label: string;
  /** Plain words before the link, in the same tap area ("Already have an account?"). */
  prefix?: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** 'link' opens a web page; 'button' acts in the app. */
  role?: 'button' | 'link';
  style?: StyleProp<ViewStyle>;
};

/** A text button in the accent colour on the dark base, at least 44pt tall. */
export function TextLink({
  label,
  prefix,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  role = 'button',
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? (prefix ? `${prefix} ${label}` : label)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {({ pressed }) => (
        <Text style={styles.text}>
          {prefix && <Text style={styles.prefix}>{prefix} </Text>}
          <Text style={[styles.label, pressed && styles.labelPressed]}>{label}</Text>
        </Text>
      )}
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
    backgroundColor: COLORS.surface,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  text: {
    ...TYPE_ROLES.body,
    textAlign: 'center',
  },
  prefix: {
    color: COLORS.text,
  },
  label: {
    ...TYPE_ROLES.label,
    color: COLORS.accent,
  },
  labelPressed: {
    color: COLORS.accentPressed,
  },
});
