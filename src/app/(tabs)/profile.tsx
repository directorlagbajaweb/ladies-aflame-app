import { Fragment } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { useTabBarSpace } from '@/components/TabBar';
import { COLORS, PROFILE, RADIUS, SPACE, TYPE_ROLES } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useProfileName } from '@/hooks/useProfileName';
import { useStreak } from '@/hooks/useStreak';
import { titleStyle } from '@/utils/titleStyle';

const ROWS: { label: string; icon: IconName; href: Href }[] = [
  { label: 'Daily reminder', icon: 'bell', href: '/reminders' },
  { label: 'About Ladies Aflame', icon: 'sparkle', href: '/about' },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  // The title steps down and stops growing at large text, so no word breaks.
  const heading = titleStyle(useWindowDimensions().fontScale);
  const router = useRouter();
  const { current, loaded } = useStreak();
  // The signed-in person's name; without an account the avatar shows the logo mark.
  const name = useProfileName();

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
      <Text
        style={[heading.style, styles.title]}
        accessibilityRole="header"
        maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
      >
        Profile
      </Text>

      <View style={styles.identity}>
        <Avatar name={name} size={PROFILE.avatarSize} />
        {name && <Text style={styles.name}>{name}</Text>}
        <Text style={styles.tagline}>Burning for Christ</Text>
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
          <Icon name="flame" size={PROFILE.streakFlameSize} color={COLORS.accent} />
          <Text style={styles.streakLabel}>day streak</Text>
        </View>
        {loaded && current === 0 && (
          <Text style={styles.streakHint}>Read or pray today to start your streak.</Text>
        )}
      </View>

      <View style={styles.list}>
        {ROWS.map((row, i) => (
          <Fragment key={row.label}>
            {i > 0 && <View style={styles.divider} />}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={row.label}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() => router.push(row.href)}
            >
              <Icon name={row.icon} size={PROFILE.rowIconSize} color={COLORS.blush} />
              <Text style={styles.rowText}>{row.label}</Text>
              <Icon name="chevron" size={PROFILE.chevronSize} color={COLORS.muted} />
            </Pressable>
          </Fragment>
        ))}
      </View>

      <LogOutRow />

      <Text style={styles.footer}>Ladies Aflame Ministry © 2027</Text>
    </ScrollView>
  );
}

/**
 * TEMPORARY until the Account area (next step): Log out, only while signed
 * in, after a confirm. Signs out on this phone only; other phones stay
 * signed in, and the journal, streak and reminders here are untouched. The
 * guard then shows Sign up.
 */
function LogOutRow() {
  const { status, logOut } = useAuth();
  if (status !== 'signedIn') return null;

  const title = 'Log out of Ladies Aflame?';
  const message = 'Your journal, streak and reminders stay on this phone.';
  const confirm = () => {
    if (Platform.OS === 'web') {
      // Alert has no buttons on web.
      if (window.confirm(`${title}\n\n${message}`)) logOut();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logOut() },
    ]);
  };

  return (
    <View style={styles.list}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log out"
        accessibilityHint="Asks first. Your journal and streak stay on this phone."
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={confirm}
      >
        <Icon name="person" size={PROFILE.rowIconSize} color={COLORS.blush} />
        <Text style={styles.rowText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACE.screen,
  },
  title: {
    color: COLORS.text,
  },
  identity: {
    marginTop: PROFILE.identityMarginTop,
    alignItems: 'center',
    gap: PROFILE.identityGap,
  },
  name: {
    ...TYPE_ROLES.h2,
    color: COLORS.text,
    textAlign: 'center',
  },
  tagline: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
    textAlign: 'center',
  },
  streakCard: {
    minHeight: PROFILE.streakHeight,
    marginTop: PROFILE.streakMarginTop,
    padding: PROFILE.cardPadding,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  streakRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: PROFILE.streakGap,
  },
  streakNumber: {
    ...TYPE_ROLES.h1,
    color: COLORS.text,
  },
  streakLabel: {
    ...TYPE_ROLES.label,
    color: COLORS.muted,
  },
  streakHint: {
    ...TYPE_ROLES.bodySmall,
    marginTop: PROFILE.streakHintGap,
    color: COLORS.muted,
    textAlign: 'center',
  },
  list: {
    marginTop: PROFILE.listMarginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  row: {
    minHeight: PROFILE.rowHeight,
    paddingHorizontal: PROFILE.rowPaddingX,
    paddingVertical: PROFILE.rowPaddingY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: PROFILE.rowGap,
  },
  rowPressed: {
    backgroundColor: COLORS.raised,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: PROFILE.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  rowText: {
    ...TYPE_ROLES.label,
    flex: 1,
    color: COLORS.text,
  },
  footer: {
    ...TYPE_ROLES.caption,
    marginTop: PROFILE.footerMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
