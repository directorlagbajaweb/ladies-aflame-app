import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { GlowHero } from '@/components/GlowHero';
import { COLORS, SPACE, STACK_SCREEN } from '@/constants/theme';
import { titleStyle } from '@/utils/titleStyle';

type Props = {
  title: string;
  /** Where Back goes when there is nothing to go back to (after a deep link). */
  fallback: Href;
  /** Under the title, still on the glow (a subtitle, for example). */
  children?: ReactNode;
};

/**
 * The top of screens outside the tabs, as on Read: a small glow band with no
 * warm spot (white text is readable on all of it) and the curved edge, the
 * back button, and the title. The title steps down and stops growing at large
 * text (titleStyle), so no word breaks in the middle. Static, so Reduce
 * Motion needs no change.
 */
export function ScreenHeader({ title, fallback, children }: Props) {
  const insets = useSafeAreaInsets();
  const heading = titleStyle(useWindowDimensions().fontScale);
  return (
    <GlowHero warm={false} minHeight={0}>
      <View style={[styles.band, { paddingTop: insets.top }]}>
        <BackButton fallback={fallback} />
        <Text
          style={[heading.style, styles.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
        >
          {title}
        </Text>
        {children}
      </View>
    </GlowHero>
  );
}

const styles = StyleSheet.create({
  band: {
    paddingHorizontal: SPACE.screen,
    paddingBottom: STACK_SCREEN.bandPaddingBottom,
  },
  title: {
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
});
