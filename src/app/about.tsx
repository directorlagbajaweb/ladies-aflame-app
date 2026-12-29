import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/LogoMark';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ABOUT, COLORS, RADIUS, SPACE, STACK_SCREEN, TYPE_ROLES } from '@/constants/theme';

export default function AboutScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      <ScreenHeader title="About" fallback="/profile" />
      <View style={styles.content}>
      <View style={styles.card}>
        <LogoMark height={ABOUT.logoHeight} />
        <View style={styles.app}>
          <Text style={styles.appName}>Ladies Aflame</Text>
          <Text style={styles.muted}>Burning for Christ</Text>
          <Text style={styles.muted}>Ladies Aflame Ministry © 2027</Text>
        </View>
      </View>

      <View style={styles.privacy}>
        <Icon name="lock" size={ABOUT.lockIconSize} color={COLORS.muted} />
        <View style={styles.privacyText}>
          <Text style={styles.muted}>Your journal is saved only on this phone.</Text>
          <Text style={styles.muted}>
            Your reading place is saved on this phone. If you&apos;re signed in, your streak is also
            saved to your account.
          </Text>
        </View>
      </View>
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
    paddingTop: STACK_SCREEN.contentTop,
    paddingHorizontal: SPACE.screen,
  },
  card: {
    padding: ABOUT.cardPadding,
    gap: ABOUT.cardGap,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  app: {
    gap: ABOUT.lineGap,
  },
  appName: {
    ...TYPE_ROLES.h2,
    color: COLORS.text,
  },
  muted: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
  privacy: {
    marginTop: ABOUT.sectionMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ABOUT.footerGap,
  },
  privacyText: {
    flexShrink: 1,
    gap: SPACE.xs,
  },
});
