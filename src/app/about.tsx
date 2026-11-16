import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import { ABOUT, COLORS, PROFILE, RADIUS, SPACING, STACK_SCREEN, TYPE } from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import { useOnboarding } from '@/context/OnboardingContext';

// The Scripture credit is read from the Bible index, which the build script
// fills from data/bible-source.json, so it changes without code changes.
const { notice, source } = BIBLE_INDEX;

export default function AboutScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
      ]}
    >
      <BackButton fallback="/profile" />
      <Text style={styles.title} accessibilityRole="header">
        About
      </Text>

      <View style={styles.app}>
        <Text style={styles.appName}>Ladies Aflame</Text>
        <Text style={styles.muted}>Burning for Christ</Text>
        <Text style={styles.muted}>Ladies Aflame Ministry © 2027</Text>
      </View>

      <Text style={styles.section} accessibilityRole="header">
        Scripture
      </Text>
      <View style={styles.sectionBody}>
        <Text style={styles.body}>{notice.title}</Text>
        <Text style={styles.body}>{notice.credit}</Text>
        <Text style={styles.muted}>Source: {source.page}</Text>
      </View>

      <View style={styles.privacy}>
        <Icon name="lock" size={ABOUT.lockIconSize} color={COLORS.muted} />
        <Text style={styles.muted}>Your journal is saved only on this phone.</Text>
      </View>

      {/* TEMP DEV: remove before release. __DEV__ is false in release builds,
          so this row is never shown there. */}
      {__DEV__ && <DevResetOnboarding />}
    </ScrollView>
  );
}

// TEMP DEV: clears the onboarded flag; the route guard then shows onboarding.
function DevResetOnboarding() {
  const { resetOnboarding } = useOnboarding();
  return (
    <Pressable accessibilityRole="button" style={styles.devRow} onPress={resetOnboarding}>
      <Text style={styles.devText}>Show onboarding again (development only)</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACING.screenX,
  },
  title: {
    ...TYPE.title,
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  app: {
    marginTop: ABOUT.appMarginTop,
    gap: ABOUT.lineGap,
  },
  appName: {
    ...TYPE.prayerTitle,
    color: COLORS.text,
  },
  section: {
    ...TYPE.sectionHeading,
    marginTop: ABOUT.sectionMarginTop,
    color: COLORS.text,
  },
  sectionBody: {
    marginTop: ABOUT.sectionGap,
    gap: ABOUT.sectionGap,
  },
  body: {
    ...TYPE.aboutBody,
    color: COLORS.text,
  },
  muted: {
    ...TYPE.subtitle,
    color: COLORS.muted,
  },
  devRow: {
    minHeight: PROFILE.rowHeight,
    marginTop: ABOUT.sectionMarginTop,
    paddingHorizontal: PROFILE.rowPaddingX,
    justifyContent: 'center',
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  devText: {
    ...TYPE.profileRow,
    color: COLORS.gold,
  },
  privacy: {
    marginTop: ABOUT.sectionMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ABOUT.footerGap,
  },
});
