import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/LogoMark';
import { PillButton } from '@/components/PillButton';
import { BRAND, COLORS, MESSAGE, SPACE, STACK_SCREEN, TYPE_ROLES } from '@/constants/theme';

type Action = { label: string; onPress: () => void };

type Props = {
  title: string;
  body?: string;
  /** Extra content under the body (development-only details). */
  children?: ReactNode;
  /** The accent pill. */
  primary: Action;
  /** The quiet pill under the primary one. */
  secondary?: Action;
};

/** Full-screen message on the dark base: logo mark, title, body, pill buttons. */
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
        <PillButton label={primary.label} onPress={primary.onPress} />
        {secondary && (
          <PillButton label={secondary.label} variant="secondary" onPress={secondary.onPress} />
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
    paddingHorizontal: SPACE.screen,
  },
  title: {
    ...TYPE_ROLES.h1,
    marginTop: MESSAGE.titleMarginTop,
    color: COLORS.text,
    textAlign: 'center',
  },
  body: {
    ...TYPE_ROLES.body,
    marginTop: MESSAGE.bodyMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
  buttons: {
    marginTop: MESSAGE.buttonsMarginTop,
    alignSelf: 'stretch',
    gap: MESSAGE.buttonGap,
  },
});
