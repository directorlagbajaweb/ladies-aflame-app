import { Fragment, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { DeleteAccountSheet } from '@/components/DeleteAccountSheet';
import { Icon, type IconName } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { SavedList } from '@/components/SavedList';
import { SectionHeader } from '@/components/SectionHeader';
import { useTabBarSpace } from '@/components/TabBar';
import { TextLink } from '@/components/TextLink';
import { WhiteCard } from '@/components/WhiteCard';
import { COLORS, PROFILE, RADIUS, SAVED_LIST, SPACE, TYPE_ROLES } from '@/constants/theme';
import { breakableEmail } from '@/content/account/validation';
import { fromDateKey } from '@/content/devotionals/today';
import { NO_SAVED_DEVOTIONALS } from '@/content/saved';
import { useAuth } from '@/context/AuthContext';
import { useSavedDevotionals } from '@/hooks/useSaved';
import { useStreak } from '@/hooks/useStreak';
import { formatDayMonth } from '@/utils/date';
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
  const { status, configured } = useAuth();
  const signedIn = status === 'signedIn';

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

      {signedIn ? (
        <AccountCard />
      ) : (
        <>
          <View style={styles.identity}>
            <Avatar name={null} size={PROFILE.avatarSize} />
            <Text style={styles.tagline}>Burning for Christ</Text>
          </View>
          {configured && <CreateAccountCard />}
        </>
      )}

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

      <SavedDevotionals />

      {signedIn && <DeleteAccountRow />}

      <Text style={styles.footer}>Ladies Aflame Ministry © 2027</Text>
    </ScrollView>
  );
}

/** Every saved devotional, newest save first; each opens that day's Read. */
function SavedDevotionals() {
  const router = useRouter();
  const { items } = useSavedDevotionals();
  // Not read yet: nothing, so it never flashes "nothing saved".
  if (!items) return null;
  return (
    <SavedList
      title="Saved Devotionals"
      empty={NO_SAVED_DEVOTIONALS}
      style={styles.saved}
      rows={items.map((item) => ({
        key: String(item.day),
        title: item.title,
        line: `${item.reference} · ${formatDayMonth(fromDateKey(item.date).getTime())}`,
        onPress: () => router.push({ pathname: '/today', params: { day: String(item.day) } }),
      }))}
    />
  );
}

/**
 * Signed in: the Account section. The initial, the first name (read-only
 * here), the email, and Log out.
 */
function AccountCard() {
  const { firstName, email } = useAuth();
  return (
    <View style={styles.account}>
      <SectionHeader title="Account" />
      <View style={styles.list}>
        <View
          style={styles.accountHeader}
          accessible
          accessibilityLabel={[
            firstName ? `First name, ${firstName}.` : null,
            email ? `Email, ${email}` : null,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <Avatar name={firstName} size={PROFILE.accountAvatar} />
          <View style={styles.accountText}>
            {firstName && <Text style={styles.accountName}>{firstName}</Text>}
            {email && <Text style={styles.accountNote}>{breakableEmail(email)}</Text>}
          </View>
        </View>
        <View style={styles.divider} />
        <LogOutRow />
      </View>
    </View>
  );
}

/**
 * Log out, after a confirm. Signs out on this phone only; other phones stay
 * signed in, and the journal, streak and reminders here are untouched. The
 * guard then shows Sign up.
 */
function LogOutRow() {
  const { logOut } = useAuth();
  const title = 'Log out of Ladies Aflame?';
  const message = 'Your journal, saves, streak and reminders stay on this phone.';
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Log out"
      accessibilityHint="Asks first. Your journal, saves and streak stay on this phone."
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={confirm}
    >
      <Icon name="person" size={PROFILE.rowIconSize} color={COLORS.blush} />
      <Text style={styles.rowText}>Log out</Text>
    </Pressable>
  );
}

/** Quiet, at the bottom, in the error colour: opens the Delete account sheet. */
function DeleteAccountRow() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete account"
        accessibilityHint="Opens a step to confirm. Deleting can't be undone."
        style={({ pressed }) => [styles.deleteRow, pressed && styles.deleteRowPressed]}
        onPress={() => setOpen(true)}
      >
        <Text style={styles.deleteText}>Delete account</Text>
      </Pressable>
      <DeleteAccountSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** "Maybe later": an invitation to make an account, in the white card. */
function CreateAccountCard() {
  const { startAccount } = useAuth();
  return (
    <WhiteCard style={styles.guestCard}>
      <Text style={styles.guestTitle} accessibilityRole="header">
        Create your account
      </Text>
      <Text style={styles.guestText}>Keep your streak safe on any phone.</Text>
      <PillButton label="Create account" onPress={() => startAccount('signUp')} style={styles.guestButton} />
      <TextLink prefix="Already have an account?" label="Log in" onPress={() => startAccount('logIn')} />
    </WhiteCard>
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
  saved: {
    marginTop: SAVED_LIST.sectionMarginTop,
  },
  account: {
    marginTop: PROFILE.accountMarginTop,
  },
  accountHeader: {
    padding: PROFILE.cardPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: PROFILE.accountGap,
  },
  accountText: {
    flex: 1,
    minWidth: 0,
  },
  accountName: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
  },
  accountNote: {
    ...TYPE_ROLES.bodySmall,
    flexShrink: 1,
    color: COLORS.muted,
  },
  deleteRow: {
    minHeight: PROFILE.rowHeight,
    marginTop: PROFILE.deleteMarginTop,
    paddingHorizontal: PROFILE.rowPaddingX,
    paddingVertical: PROFILE.rowPaddingY,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.card,
  },
  deleteRowPressed: {
    backgroundColor: COLORS.surface,
  },
  deleteText: {
    ...TYPE_ROLES.label,
    color: COLORS.error,
    textAlign: 'center',
  },
  guestCard: {
    marginTop: PROFILE.guestCardMarginTop,
    padding: PROFILE.guestCardPadding,
    alignItems: 'center',
    gap: PROFILE.guestCardGap,
  },
  guestTitle: {
    ...TYPE_ROLES.h3,
    color: COLORS.ink,
    textAlign: 'center',
  },
  guestText: {
    ...TYPE_ROLES.body,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  guestButton: {
    alignSelf: 'stretch',
    marginTop: PROFILE.guestCardGap,
  },
  footer: {
    ...TYPE_ROLES.caption,
    marginTop: PROFILE.footerMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
