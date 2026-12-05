import { useRef, useState, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { DECORATIVE } from '@/components/decorative';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';
import { cleanCode, CODE_LENGTH } from '@/content/account/validation';

type Props = {
  value: string;
  onChange: (code: string) => void;
  /** Called once all six digits are in. */
  onComplete?: (code: string) => void;
  /** Shows every box with the error edge (wrong or expired code). */
  invalid?: boolean;
  editable?: boolean;
  autoFocus?: boolean;
  ref?: Ref<TextInputInstance>;
};

/**
 * The 6-digit code as six boxes. One real text field lies over them, so
 * typing, pasting the whole code and the keyboard's suggestion from Mail
 * (iOS) or Messages all work, and screen readers find a single field
 * labelled "6-digit code". The boxes are drawn for sighted people only.
 */
export function CodeInput({ value, onChange, onComplete, invalid = false, editable = true, autoFocus, ref }: Props) {
  const [focused, setFocused] = useState(false);
  // Each box's width, so a digit never grows wider than its box at large text.
  const [boxWidth, setBoxWidth] = useState(0);
  const digitMaxScale = boxWidth
    ? Math.max(1, (boxWidth * ACCOUNT.codeDigitShare) / TYPE_ROLES.h2.fontSize)
    : 1;
  const local = useRef<TextInputInstance>(null);
  const digits = cleanCode(value);
  // The box the next digit goes in (the last one once all six are in).
  const current = Math.min(digits.length, CODE_LENGTH - 1);

  const setRefs = (node: TextInputInstance | null) => {
    local.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: TextInputInstance | null }).current = node;
  };

  return (
    <Pressable onPress={() => local.current?.focus()} accessible={false}>
      <View
        style={styles.row}
        {...DECORATIVE}
        onLayout={(e) =>
          setBoxWidth((e.nativeEvent.layout.width - ACCOUNT.codeBoxGap * (CODE_LENGTH - 1)) / CODE_LENGTH)
        }
      >
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View
            key={i}
            style={[
              styles.box,
              focused && i === current && styles.boxCurrent,
              invalid && styles.boxInvalid,
            ]}
          >
            <Text style={styles.digit} maxFontSizeMultiplier={digitMaxScale}>
              {digits[i] ?? ''}
            </Text>
          </View>
        ))}
      </View>
      <TextInput
        ref={setRefs}
        value={digits}
        onChangeText={(text) => {
          const code = cleanCode(text);
          onChange(code);
          if (code.length === CODE_LENGTH) onComplete?.(code);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={editable}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        caretHidden
        accessibilityLabel="6-digit code"
        accessibilityHint={invalid ? 'The code was not accepted.' : 'Type the code from the email.'}
        aria-invalid={invalid}
        style={styles.input}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: ACCOUNT.codeBoxGap,
  },
  box: {
    flex: 1,
    minHeight: ACCOUNT.codeBoxHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ACCOUNT.fieldRadius,
    borderWidth: ACCOUNT.fieldBorder,
    borderColor: COLORS.fieldEdgeOnLight,
    backgroundColor: COLORS.white,
  },
  boxCurrent: {
    borderWidth: ACCOUNT.fieldBorderFocused,
    borderColor: COLORS.accent,
  },
  boxInvalid: {
    borderWidth: ACCOUNT.fieldBorderFocused,
    borderColor: COLORS.errorOnLight,
  },
  digit: {
    ...TYPE_ROLES.h2,
    color: COLORS.ink,
  },
  // Covers the boxes, invisible, so a tap anywhere lands in it. Not opacity 0,
  // which some platforms treat as "not there" for autofill.
  input: {
    ...StyleSheet.absoluteFill,
    color: 'transparent',
    backgroundColor: 'transparent',
    opacity: 0.02,
    fontSize: 1,
  },
});
