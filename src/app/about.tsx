import { useState, useSyncExternalStore } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/LogoMark';
import { PillButton } from '@/components/PillButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import {
  ABOUT,
  BLOCK,
  COLORS,
  FIELD,
  LARGE_TEXT,
  RADIUS,
  REMINDERS,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import { DAYS_IN_YEAR } from '@/content/devotionals';
import { useAuth } from '@/context/AuthContext';
import { useOnboarding } from '@/context/OnboardingContext';
import { getPreviewDay, setPreviewDay, subscribePreviewDay } from '@/dev/dayPreview';
import { useReduceMotion } from '@/hooks/useReduceMotion';

// The Scripture credit is read from the Bible index, which the build script
// fills from data/bible-source.json, so it changes without code changes.
const { notice, source } = BIBLE_INDEX;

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

      <View style={styles.section}>
        <SectionHeader title="Scripture" />
      </View>
      <View style={[styles.card, styles.sectionBody]}>
        <Text style={styles.body}>{notice.title}</Text>
        <Text style={styles.body}>{notice.credit}</Text>
        <Text style={styles.muted}>Source: {source.page}</Text>
      </View>

      <View style={styles.privacy}>
        <Icon name="lock" size={ABOUT.lockIconSize} color={COLORS.muted} />
        <View style={styles.privacyText}>
          <Text style={styles.muted}>Your journal is saved only on this phone.</Text>
          <Text style={styles.muted}>Your reading place and streak are saved on this phone.</Text>
        </View>
      </View>

      {/* TEMP DEV: remove before release. __DEV__ is false in release builds,
          so this row is never shown there. */}
      {__DEV__ && <DevResetOnboarding />}
      {__DEV__ && <DevStartOver />}
      {__DEV__ && <DevPreviewDay />}
      {__DEV__ && <DevGallery />}
      </View>
    </ScrollView>
  );
}

// TEMP DEV: clears the onboarded flag and "Maybe later"; the route guard then
// shows onboarding, then Sign up (unless signed in).
function DevResetOnboarding() {
  const { resetOnboarding } = useOnboarding();
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.devRow, pressed && styles.pressed]}
      onPress={resetOnboarding}
    >
      <Text style={styles.devText}>Show onboarding again (development only)</Text>
    </Pressable>
  );
}

// TEMP DEV: signs out on this phone only, forgets "Maybe later" and the cached
// name, and shows onboarding again, then Sign up. The journal, its key, the
// streak and reminders stay; nothing is deleted on the server.
function DevStartOver() {
  const { resetOnboarding } = useOnboarding();
  const { startOverForDev } = useAuth();
  const startOver = async () => {
    const signedOut = await startOverForDev();
    if (!signedOut) {
      Alert.alert('Not signed out', 'Signing out failed (offline?). Onboarding will show again, but you are still signed in.');
    }
    await resetOnboarding();
  };
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.devRow, styles.devRowNext, pressed && styles.pressed]}
      onPress={startOver}
    >
      <Text style={styles.devText}>Start over as a new user (development only)</Text>
    </Pressable>
  );
}

// TEMP DEV: opens the redesign's component gallery (src/dev/Gallery.tsx).
function DevGallery() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.devRow, styles.devRowNext, pressed && styles.pressed]}
      onPress={() => router.push('/dev-gallery')}
    >
      <Text style={styles.devText}>Component gallery (development only)</Text>
    </Pressable>
  );
}

// TEMP DEV: shows another day's devotional on Home, to check its layout. Held
// in memory only (src/dev/dayPreview.ts); the date and streak are unaffected.
function DevPreviewDay() {
  const previewDay = useSyncExternalStore(subscribePreviewDay, getPreviewDay, getPreviewDay);
  const [open, setOpen] = useState(false);
  const reduceMotion = useReduceMotion();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.devRow, styles.devRowNext, pressed && styles.pressed]}
        onPress={() => setOpen(true)}
      >
        <Text style={styles.devText}>Preview a day (development only)</Text>
        <Text style={styles.muted}>
          {previewDay === null ? 'Showing today' : `Showing Day ${previewDay}`}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setOpen(false)}
      >
        {open && <DevPreviewSheet current={previewDay} onClose={() => setOpen(false)} />}
      </Modal>
    </>
  );
}

function DevPreviewSheet({ current, onClose }: { current: number | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(current === null ? '' : String(current));
  const [error, setError] = useState(false);
  const stacked = useWindowDimensions().fontScale >= LARGE_TEXT.stackButtonsAt;

  const show = () => {
    const day = Number(text.trim());
    if (!/^\d+$/.test(text.trim()) || day < 1 || day > DAYS_IN_YEAR) {
      setError(true);
      return;
    }
    setPreviewDay(day);
    onClose();
  };

  return (
    <View style={styles.backdrop}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessible={false}
        importantForAccessibility="no"
      />
      <View
        style={[styles.sheet, { paddingBottom: insets.bottom + REMINDERS.sheetBottomGap }]}
        accessibilityViewIsModal
      >
        <Text style={styles.sheetTitle} accessibilityRole="header">
          Preview a day
        </Text>
        <Text style={styles.fieldLabel} nativeID="devPreviewDayLabel">
          Day (1 to {DAYS_IN_YEAR})
        </Text>
        <TextInput
          style={styles.field}
          value={text}
          onChangeText={(value) => {
            setText(value);
            setError(false);
          }}
          onSubmitEditing={show}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={3}
          autoFocus
          accessibilityLabel={`Day, 1 to ${DAYS_IN_YEAR}`}
          aria-labelledby="devPreviewDayLabel"
          placeholder="1"
          placeholderTextColor={COLORS.muted}
          selectionColor={COLORS.accent}
        />
        <Text
          style={[styles.muted, styles.fieldNote, error && styles.fieldError]}
          accessibilityLiveRegion="polite"
        >
          {error
            ? `Enter a whole number from 1 to ${DAYS_IN_YEAR}.`
            : 'Kept in memory only, until the app restarts.'}
        </Text>

        <View style={[styles.sheetButtons, stacked && styles.sheetButtonsStacked]}>
          <PillButton
            label="Use today"
            variant="secondary"
            style={!stacked && styles.sheetButtonInRow}
            onPress={() => {
              setPreviewDay(null);
              onClose();
            }}
          />
          <PillButton
            label="Show day"
            style={!stacked && styles.sheetButtonInRow}
            onPress={show}
          />
        </View>
      </View>
    </View>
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
  section: {
    marginTop: ABOUT.sectionMarginTop,
  },
  sectionBody: {
    marginTop: ABOUT.sectionGap,
  },
  body: {
    ...TYPE_ROLES.body,
    color: COLORS.text,
  },
  muted: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
  pressed: {
    backgroundColor: COLORS.raised,
  },
  devRow: {
    minHeight: ABOUT.devRowHeight,
    marginTop: ABOUT.sectionMarginTop,
    paddingHorizontal: ABOUT.cardPadding,
    paddingVertical: ABOUT.sectionGap,
    justifyContent: 'center',
    gap: ABOUT.lineGap,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  devText: {
    ...TYPE_ROLES.label,
    color: COLORS.blush,
  },
  devRowNext: {
    marginTop: ABOUT.sectionGap,
  },
  // TEMP DEV preview sheet: the same parts as the reminder time sheet.
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: REMINDERS.backdrop,
  },
  sheet: {
    paddingTop: REMINDERS.sheetPaddingTop,
    paddingHorizontal: SPACE.screen,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sheetTitle: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
    textAlign: 'center',
  },
  fieldLabel: {
    ...TYPE_ROLES.bodySmall,
    marginTop: REMINDERS.columnsMarginTop,
    marginBottom: ABOUT.lineGap * 2,
    color: COLORS.text,
  },
  // The search pill's look, as a number field.
  field: {
    ...TYPE_ROLES.input,
    minHeight: BLOCK.searchPillHeight,
    paddingHorizontal: BLOCK.searchPaddingX,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: FIELD.border,
    backgroundColor: FIELD.fill,
    color: COLORS.text,
  },
  fieldNote: {
    marginTop: ABOUT.lineGap * 2,
  },
  fieldError: {
    color: COLORS.blush,
  },
  sheetButtons: {
    marginTop: REMINDERS.buttonsMarginTop,
    flexDirection: 'row',
    gap: REMINDERS.buttonGap,
  },
  sheetButtonsStacked: {
    flexDirection: 'column-reverse',
  },
  sheetButtonInRow: {
    flex: 1,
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
