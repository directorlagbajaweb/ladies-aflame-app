import { useState, useSyncExternalStore } from 'react';
import {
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

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import {
  ABOUT,
  BUTTON,
  COLORS,
  GLASS,
  LARGE_TEXT,
  PROFILE,
  RADIUS,
  REMINDERS,
  SEARCH,
  SPACE,
  SPACING,
  STACK_SCREEN,
  TYPE,
} from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import { DAYS_IN_YEAR } from '@/content/devotionals';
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
        <View style={styles.privacyText}>
          <Text style={styles.muted}>Your journal is saved only on this phone.</Text>
          <Text style={styles.muted}>Your reading place and streak are saved on this phone.</Text>
        </View>
      </View>

      {/* TEMP DEV: remove before release. __DEV__ is false in release builds,
          so this row is never shown there. */}
      {__DEV__ && <DevResetOnboarding />}
      {__DEV__ && <DevPreviewDay />}
      {__DEV__ && <DevGallery />}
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

// TEMP DEV: opens the redesign's component gallery (src/dev/Gallery.tsx).
function DevGallery() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.devRow, styles.devRowNext]}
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
        style={[styles.devRow, styles.devRowNext]}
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
          <Pressable
            accessibilityRole="button"
            style={[styles.sheetButton, !stacked && styles.sheetButtonInRow, styles.todayButton]}
            onPress={() => {
              setPreviewDay(null);
              onClose();
            }}
          >
            <Text style={[styles.sheetButtonText, styles.todayText]}>Use today</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.sheetButton, !stacked && styles.sheetButtonInRow, styles.showButton]}
            onPress={show}
          >
            <Text style={[styles.sheetButtonText, styles.showText]}>Show day</Text>
          </Pressable>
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
    color: COLORS.blush,
  },
  devRowNext: {
    marginTop: ABOUT.sectionGap,
    paddingVertical: ABOUT.sectionGap,
    gap: ABOUT.lineGap,
  },
  // TEMP DEV preview sheet: the same parts as the reminder time sheet.
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: REMINDERS.backdrop,
  },
  sheet: {
    paddingTop: REMINDERS.sheetPaddingTop,
    paddingHorizontal: SPACING.screenX,
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sheetTitle: {
    ...TYPE.sectionHeading,
    color: COLORS.text,
    textAlign: 'center',
  },
  fieldLabel: {
    ...TYPE.subtitle,
    marginTop: REMINDERS.columnsMarginTop,
    marginBottom: ABOUT.lineGap * 2,
    color: COLORS.text,
  },
  field: {
    ...TYPE.searchInput,
    minHeight: SEARCH.fieldHeight,
    paddingHorizontal: SEARCH.fieldPaddingLeft,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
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
  sheetButton: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayButton: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  showButton: {
    backgroundColor: COLORS.accent,
  },
  sheetButtonText: {
    ...TYPE.button,
  },
  todayText: {
    color: COLORS.text,
  },
  showText: {
    color: COLORS.onAccent,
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
