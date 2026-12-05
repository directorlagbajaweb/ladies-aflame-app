import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GlowHero } from '@/components/GlowHero';
import { PillButton } from '@/components/PillButton';
import { ACCOUNT, COLORS, SPACE, STACK_SCREEN, TYPE_ROLES } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { titleStyle } from '@/utils/titleStyle';

/**
 * Once, straight after signing up: the person's initial and "Welcome, Grace".
 * Continue opens Home (the guard moves on when finishWelcome runs).
 */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { firstName, finishWelcome } = useAuth();
  const heading = titleStyle(useWindowDimensions().fontScale);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }]}
    >
      <GlowHero minHeight={0}>
        <View style={[styles.hero, { paddingTop: insets.top + ACCOUNT.headerTop }]}>
          <Avatar name={firstName} size={ACCOUNT.welcomeAvatar} />
        </View>
      </GlowHero>
      <View style={styles.body}>
        <Text
          style={[heading.style, styles.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
        >
          {firstName ? `Welcome, ${firstName}` : 'Welcome'}
        </Text>
        <Text style={styles.text}>
          Your account is ready. Your streak now follows you to any phone you sign in on.
        </Text>
        <Text style={styles.text}>Your journal stays private, only on this phone.</Text>
        <PillButton label="Continue" onPress={finishWelcome} style={styles.button} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: SPACE.screen,
    paddingBottom: STACK_SCREEN.bandPaddingBottom,
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: SPACE.screen,
    gap: ACCOUNT.welcomeGap,
  },
  title: {
    color: COLORS.text,
    textAlign: 'center',
  },
  text: {
    ...TYPE_ROLES.body,
    color: COLORS.text,
    textAlign: 'center',
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
});
