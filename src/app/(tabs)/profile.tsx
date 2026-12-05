import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/TabBar';
import { Icon } from '@/components/Icon';
import {
  COLORS,
  GLASS,
  PROFILE,
  RADIUS,
  SPACING,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import { useStreak } from '@/hooks/useStreak';

// The display name will come from sign-up later. There is no source for it yet
// and nothing stores one, so no name line is shown.
const DISPLAY_NAME: string | null = null;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { current, loaded } = useStreak();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + PROFILE.screenPaddingTop,
          paddingBottom: tabBarSpace + PROFILE.bottomGap,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Profile
        </Text>
      </View>

      <View style={styles.identity}>
        <View style={styles.avatar}>
          <Icon name="person" size={PROFILE.avatarIconSize} color={COLORS.textSoft} />
        </View>
        {DISPLAY_NAME && <Text style={styles.name}>{DISPLAY_NAME}</Text>}
        <Text
          style={[
            styles.tagline,
            { marginTop: DISPLAY_NAME ? PROFILE.taglineAfterName : PROFILE.taglineAfterAvatar },
          ]}
        >
          Burning for Christ
        </Text>
      </View>

      <View
        style={styles.streakCard}
        accessible
        accessibilityLabel={
          !loaded
            ? 'Streak: loading'
            : current === 0
              ? 'Streak: 0 days. Read or pray today to start your streak.'
              : `Streak: ${current} ${current === 1 ? 'day' : 'days'}`
        }
      >
        <View style={styles.streakRow}>
          {/* A dash until the saved days are read, so it never flashes 0. */}
          <Text style={styles.streakNumber}>{loaded ? current : '–'}</Text>
          <Icon name="flame" size={PROFILE.streakFlameSize} color={COLORS.blush} />
          <Text style={styles.streakLabel}>day streak</Text>
        </View>
        {loaded && current === 0 && (
          <Text style={styles.streakHint}>Read or pray today to start your streak.</Text>
        )}
      </View>

      <View style={styles.list}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Daily reminder"
          style={styles.row}
          onPress={() => router.push('/reminders')}
        >
          <Text style={styles.rowText}>Daily reminder</Text>
          <Icon name="chevron" size={PROFILE.chevronSize} color={COLORS.muted} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="About Ladies Aflame"
          style={styles.row}
          onPress={() => router.push('/about')}
        >
          <Text style={styles.rowText}>About Ladies Aflame</Text>
          <Icon name="chevron" size={PROFILE.chevronSize} color={COLORS.muted} />
        </Pressable>
      </View>

      <Text style={styles.footer}>Ladies Aflame Ministry © 2027</Text>
    </ScrollView>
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
  header: {
    minHeight: PROFILE.headerHeight,
  },
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
  identity: {
    marginTop: PROFILE.identityMarginTop,
    alignItems: 'center',
  },
  avatar: {
    width: PROFILE.avatarSize,
    height: PROFILE.avatarSize,
    borderRadius: PROFILE.avatarSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  name: {
    ...TYPE.prayerTitle,
    marginTop: PROFILE.nameMarginTop,
    color: COLORS.text,
    textAlign: 'center',
  },
  tagline: {
    ...TYPE.tagline,
    color: COLORS.muted,
    textAlign: 'center',
  },
  streakCard: {
    minHeight: PROFILE.streakHeight,
    marginTop: PROFILE.streakMarginTop,
    paddingVertical: SPACING.screenX / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: WHITE_ALPHA.streakFill,
    boxShadow: PROFILE.streakHighlight,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PROFILE.streakGap,
  },
  streakNumber: {
    ...TYPE.streakNumber,
    color: COLORS.white,
  },
  streakLabel: {
    ...TYPE.subtitle,
    color: COLORS.muted,
  },
  streakHint: {
    ...TYPE.subtitle,
    marginTop: PROFILE.streakHintGap,
    paddingHorizontal: SPACING.screenX / 2,
    color: COLORS.muted,
    textAlign: 'center',
  },
  list: {
    marginTop: PROFILE.listMarginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  row: {
    minHeight: PROFILE.rowHeight,
    paddingHorizontal: PROFILE.rowPaddingX,
    paddingVertical: PROFILE.rowPaddingY,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: PROFILE.streakGap,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: PROFILE.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  rowText: {
    ...TYPE.profileRow,
    flexShrink: 1,
    color: COLORS.text,
  },
  footer: {
    ...TYPE.caption,
    marginTop: PROFILE.footerMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
