import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/LogoMark';
import {
  BRAND,
  BUTTON,
  COLORS,
  GLASS,
  MESSAGE,
  RADIUS,
  SPACING,
  STACK_SCREEN,
  TYPE,
} from '@/constants/theme';

type Action = { label: string; onPress: () => void };

type Props = {
  title: string;
  body?: string;
  /** Extra content under the body (development-only details). */
  children?: ReactNode;
  /** Accent pill. */
  primary: Action;
  /** Glass pill under the primary one. */
  secondary?: Action;
};

/** Full-screen message in the dark style: logo mark, title, body, buttons. */
export function MessageScreen({ title, body, children, primary, secondary }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + STACK_SCREEN.bottomGap,
          paddingBottom: insets.bottom + STACK_SCREEN.bottomGap,
        },
      ]}
    >
      <LogoMark height={BRAND.messageLogoHeight} />
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {body && <Text style={styles.body}>{body}</Text>}
      {children}

      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" style={[styles.button, styles.primary]} onPress={primary.onPress}>
          <Text style={[styles.buttonText, styles.primaryText]}>{primary.label}</Text>
        </Pressable>
        {secondary && (
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.secondary]}
            onPress={secondary.onPress}
          >
            <Text style={[styles.buttonText, styles.secondaryText]}>{secondary.label}</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Centred when it fits, scrolls when it doesn't (large text).
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.screenX,
  },
  title: {
    ...TYPE.title,
    marginTop: MESSAGE.titleMarginTop,
    color: COLORS.text,
    textAlign: 'center',
  },
  body: {
    ...TYPE.aboutBody,
    marginTop: MESSAGE.bodyMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
  buttons: {
    marginTop: MESSAGE.buttonsMarginTop,
    alignSelf: 'stretch',
    gap: MESSAGE.buttonGap,
  },
  button: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: MESSAGE.buttonPaddingX,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  primary: {
    backgroundColor: COLORS.accent,
  },
  secondary: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  buttonText: {
    ...TYPE.button,
  },
  primaryText: {
    color: COLORS.onAccent,
  },
  secondaryText: {
    color: COLORS.text,
  },
});
