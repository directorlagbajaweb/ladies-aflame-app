import { useState, type Ref } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { Icon } from '@/components/Icon';
import { ACCOUNT, COLORS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import type { FieldState } from '@/content/account/validation';

type Props = Omit<TextInputProps, 'style' | 'secureTextEntry' | 'onFocus' | 'onBlur'> & {
  label: string;
  /** What the field shows: empty, focused, valid or invalid (see fieldState). */
  state: FieldState;
  /** Shown under the field while it is invalid. */
  error?: string | null;
  /** A quiet line under the field ("Your name can't be changed later"). */
  hint?: string;
  /** A password: hidden, with a Show/Hide button. */
  password?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  ref?: Ref<TextInputInstance>;
};

/**
 * A labelled text field on the account screens' white card: a light outlined
 * box with ink text. The edge is accent while typing, and the error colour
 * with an icon and a message when invalid; a valid field shows a check. Never
 * colour alone: every state has an icon or words too. The box grows with
 * large text.
 */
export function TextField({
  label,
  state,
  error,
  hint,
  password = false,
  onFocus,
  onBlur,
  ref,
  ...input
}: Props) {
  const [shown, setShown] = useState(false);
  const invalid = state === 'invalid' && !!error;
  const message = invalid ? error : hint;

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.box,
          state === 'focused' && styles.boxFocused,
          invalid && styles.boxInvalid,
        ]}
      >
        <TextInput
          ref={ref}
          {...input}
          style={styles.input}
          placeholderTextColor={COLORS.inkMuted}
          selectionColor={COLORS.accentOnLight}
          cursorColor={COLORS.accentOnLight}
          secureTextEntry={password && !shown}
          accessibilityLabel={label}
          // The error or hint is read after the label.
          accessibilityHint={message ?? undefined}
          aria-invalid={invalid}
          onFocus={onFocus}
          onBlur={onBlur}
        />
        {state === 'valid' && !password && (
          <Icon name="check" size={ACCOUNT.fieldIconSize} color={COLORS.successOnLight} />
        )}
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? 'Hide password' : 'Show password'}
            onPress={() => setShown((s) => !s)}
            style={styles.eye}
            hitSlop={4}
          >
            <Icon name={shown ? 'eyeOff' : 'eye'} size={ACCOUNT.fieldIconSize} color={COLORS.inkMuted} />
          </Pressable>
        )}
      </View>
      {message ? (
        <View style={styles.message}>
          {invalid && (
            <View style={styles.messageIcon}>
              <Icon name="alert" size={ACCOUNT.messageIconSize} color={COLORS.errorOnLight} />
            </View>
          )}
          <Text style={[styles.messageText, invalid && styles.errorText]}>{message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    ...TYPE_ROLES.label,
    marginBottom: ACCOUNT.labelGap,
    color: COLORS.ink,
  },
  box: {
    minHeight: ACCOUNT.fieldHeight,
    paddingLeft: ACCOUNT.fieldPaddingX,
    paddingRight: ACCOUNT.fieldPaddingX - ACCOUNT.fieldBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT.messageGap,
    borderRadius: ACCOUNT.fieldRadius,
    borderWidth: ACCOUNT.fieldBorder,
    borderColor: COLORS.fieldEdgeOnLight,
    backgroundColor: COLORS.white,
  },
  // The thicker edge is inset by the same amount, so the text doesn't move.
  boxFocused: {
    borderWidth: ACCOUNT.fieldBorderFocused,
    paddingLeft: ACCOUNT.fieldPaddingX - (ACCOUNT.fieldBorderFocused - ACCOUNT.fieldBorder),
    paddingRight: ACCOUNT.fieldPaddingX - ACCOUNT.fieldBorderFocused,
    borderColor: COLORS.accent,
  },
  boxInvalid: {
    borderWidth: ACCOUNT.fieldBorderFocused,
    paddingLeft: ACCOUNT.fieldPaddingX - (ACCOUNT.fieldBorderFocused - ACCOUNT.fieldBorder),
    paddingRight: ACCOUNT.fieldPaddingX - ACCOUNT.fieldBorderFocused,
    borderColor: COLORS.errorOnLight,
  },
  input: {
    ...TYPE_ROLES.input,
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    minHeight: ACCOUNT.fieldHeight - 2 * ACCOUNT.fieldBorderFocused,
    color: COLORS.ink,
    // The box's own edge shows focus; no second ring from the browser (web).
    // 'none' isn't in React Native's style types, but react-native-web passes it on.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  eye: {
    width: TAP_TARGET,
    height: TAP_TARGET,
    marginRight: -((TAP_TARGET - ACCOUNT.fieldIconSize) / 2) + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    marginTop: ACCOUNT.messageGap,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ACCOUNT.messageGap,
  },
  // Centred on the first line of the message.
  messageIcon: {
    marginTop: (TYPE_ROLES.bodySmall.lineHeight - ACCOUNT.messageIconSize) / 2,
  },
  messageText: {
    ...TYPE_ROLES.bodySmall,
    flexShrink: 1,
    color: COLORS.inkMuted,
  },
  errorText: {
    color: COLORS.errorOnLight,
  },
});
