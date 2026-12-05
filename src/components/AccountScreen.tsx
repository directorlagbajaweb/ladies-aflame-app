import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { GlowHero } from '@/components/GlowHero';
import { ACCOUNT, COLORS, SPACE, STACK_SCREEN, TYPE_ROLES } from '@/constants/theme';
import { titleStyle } from '@/utils/titleStyle';

type Props = {
  title: string;
  /** Under the title, on the glow. */
  subtitle?: string;
  /** A back button, going here when there is nothing to go back to. */
  back?: Href;
  children: ReactNode;
};

/**
 * The frame of the account screens (Sign up, the code, Log in): the title
 * band on the glow with no warm spot (white text reads on all of it), then
 * the form on the dark base. Scrolls, and moves up out of the keyboard's way,
 * so every field and button can be reached at any text size.
 */
export function AccountScreen({ title, subtitle, back, children }: Props) {
  const insets = useSafeAreaInsets();
  const heading = titleStyle(useWindowDimensions().fontScale);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <GlowHero warm={false} minHeight={0}>
          <View style={[styles.band, { paddingTop: insets.top + (back ? 0 : ACCOUNT.headerTop) }]}>
            {back && <BackButton fallback={back} />}
            <Text
              style={[heading.style, styles.title]}
              accessibilityRole="header"
              maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
            >
              {title}
            </Text>
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          </View>
        </GlowHero>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  band: {
    paddingHorizontal: SPACE.screen,
    paddingBottom: STACK_SCREEN.bandPaddingBottom,
  },
  title: {
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  subtitle: {
    ...TYPE_ROLES.body,
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  content: {
    paddingTop: ACCOUNT.formTop,
    paddingHorizontal: SPACE.screen,
  },
});
