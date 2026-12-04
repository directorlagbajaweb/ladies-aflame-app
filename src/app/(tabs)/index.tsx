import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/LogoMark';
import {
  CHIP_GLASS,
  COLORS,
  GLASS,
  HOME,
  LARGE_TEXT,
  RADIUS,
  SHADOW,
  SPACING,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import { DAYS_IN_YEAR } from '@/content/devotionals';
import { fromDateKey } from '@/content/devotionals/today';
import { useStreak } from '@/hooks/useStreak';
import { useToday } from '@/hooks/useToday';
import { formatLongDate } from '@/utils/date';
import { homePhotoBandHeight, homeVerseStyle } from '@/utils/homeLayout';

// The design's pink dot on the bell means something new is waiting. Nothing
// is yet, so it is hidden; set this to true to bring it back.
const SHOW_BELL_DOT = false;

// The same photo every day for now.
// TEMP: source and licence unverified (from Figma Make). See RELEASE-CHECKLIST.md.
const CARD_PHOTO = require('../../../assets/images/home-card.jpg');

// Header buttons are 42px; this brings their tap area to 44px.
const HEADER_HIT_SLOP = (44 - HOME.headerButtonSize) / 2;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  // The card fills the rest of the screen. When its content is taller than
  // that, the whole page scrolls instead of anything overlapping.
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <Header />
        <Week />
        <DevotionalCard />
      </ScrollView>
    </View>
  );
}

function Header() {
  const router = useRouter();
  return (
    <View style={styles.topBar}>
      <View style={styles.brand}>
        <LogoMark />
        <Text
          style={styles.brandText}
          accessibilityRole="header"
          maxFontSizeMultiplier={LARGE_TEXT.brandMaxScale}
        >
          Ladies Aflame
        </Text>
      </View>

      <View style={styles.headerActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search the Bible"
          hitSlop={HEADER_HIT_SLOP}
          style={styles.headerButton}
          onPress={() => router.push('/search')}
        >
          <Icon name="search" size={HOME.headerIconSize} color={COLORS.text} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reminders"
          hitSlop={HEADER_HIT_SLOP}
          style={styles.headerButton}
          onPress={() => router.push('/reminders')}
        >
          <Icon name="bell" size={HOME.headerIconSize} color={COLORS.text} />
          {SHOW_BELL_DOT && <View style={styles.notificationDot} />}
        </Pressable>
      </View>
    </View>
  );
}

// The real week, Monday to Sunday. A day is done when Prayer or Read was opened that day.
function Week() {
  const { week } = useStreak();
  const done = week.filter((d) => d.done).map((d) => d.name);
  const summary = done.length
    ? `This week, done on ${done.join(', ')}`
    : 'This week, no day done yet';

  return (
    <View style={styles.week}>
      <View style={styles.weekHeading}>
        <Text style={styles.weekTitle} accessibilityRole="header">
          This week
        </Text>
      </View>
      <View style={styles.weekRow} accessible accessibilityLabel={summary}>
        {week.map((day) => (
          <View key={day.key} style={styles.day}>
            {/* Done: white ring and check. Today, not done yet: white ring only. */}
            <View style={[styles.dayCircle, (day.done || day.isToday) && styles.dayDone]}>
              {day.done && <Icon name="check" size={HOME.checkSize} color={COLORS.white} />}
            </View>
            <Text style={styles.dayLabel}>{day.letter}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// The photo band at the top of the card. Nothing is drawn over the photo
// apart from the Day badge. Cropped to keep the closed eyes, nose and praying
// hands in view (HOME.photoPosition). The band's own #151313 shows while it
// loads. Decorative, so it is hidden from screen readers (aria-hidden on web).
function CardPhoto({ height, children }: { height: number; children: ReactNode }) {
  return (
    <View style={[styles.photoBand, { height }]}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        <Image
          source={CARD_PHOTO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={HOME.photoPosition}
          accessible={false}
        />
      </View>
      {children}
    </View>
  );
}

function DevotionalCard() {
  const { dateKey, day, devotional, isPreview } = useToday();
  // Switching tabs this way updates the tab state, so the floating bar
  // highlights the tab that opens.
  const router = useRouter();
  const { height: windowHeight, fontScale } = useWindowDimensions();

  // The card ends 12px above the screen bottom and runs behind the tab bar, so
  // the buttons sit a fixed gap above the bar (which moves up on phones with a
  // tall bottom inset) once the page is scrolled to the end.
  const actionsBottom = useTabBarSpace() - HOME.cardInset + HOME.actionsAboveBar;
  // With large text the round buttons stack, as side-by-side buttons do elsewhere.
  const stacked = fontScale >= LARGE_TEXT.stackButtonsAt;

  return (
    <View style={styles.card}>
      <CardPhoto height={homePhotoBandHeight(windowHeight)}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            Day {day} of {DAYS_IN_YEAR}
            {/* TEMP DEV: a day chosen with About > Preview a day. */}
            {__DEV__ && isPreview && ' · Preview'}
          </Text>
        </View>
      </CardPhoto>

      {/* Everything below sits on the card surface, in normal flow: it never
          overlaps, the verse is never cut off, and the page scrolls. */}
      <View style={[styles.body, { paddingBottom: actionsBottom }]}>
        <Text style={styles.cardDate}>{formatLongDate(fromDateKey(dateKey).getTime())}</Text>
        <Text style={styles.cardTitle} accessibilityRole="header">
          {devotional.title}
        </Text>
        <Text style={[styles.verse, homeVerseStyle(devotional.verse.text)]}>
          {devotional.verse.text}
        </Text>

        <View style={styles.reference}>
          <Icon name="book" size={HOME.referenceIconSize} color={COLORS.muted} />
          <Text style={styles.referenceText}>{devotional.verse.reference}</Text>
        </View>
        {(devotional.reading || devotional.audio) && (
          <View style={styles.tags}>
            {devotional.reading && (
              <View
                style={styles.tag}
                accessible
                accessibilityLabel={`Bible reading, ${devotional.reading.reference}`}
              >
                <Text style={styles.tagText}>{devotional.reading.reference}</Text>
              </View>
            )}
            {devotional.audio && (
              <View style={[styles.tag, styles.tagWithIcon]}>
                <Icon name="headphones" size={HOME.tagIconSize} color={WHITE_ALPHA.tagText} />
                <Text style={styles.tagText}>{formatDuration(devotional.audio.seconds)}</Text>
              </View>
            )}
          </View>
        )}

        {/* Keeps the buttons at the bottom when the card is taller than its content. */}
        <View style={styles.spacer} />

        <View style={[styles.actions, stacked && styles.actionsStacked]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Journal"
            onPress={() => {
              // Open the write screen over the Journal tab, so saving returns to the list.
              router.navigate('/journal');
              router.push('/journal-entry');
            }}
            style={[styles.glassButton, styles.journalButton]}
          >
            <Icon name="journal" size={HOME.journalIconSize} color={COLORS.white} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            // There is no audio yet, so this opens the day's prayer.
            accessibilityLabel={devotional.audio ? 'Listen' : 'Prayer'}
            onPress={() => router.navigate('/prayer')}
            style={[styles.glassButton, styles.listenButton]}
          >
            <Icon name="headphones" size={HOME.listenIconSize} color={COLORS.gold} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Read"
            // Over Home, so Back returns here.
            onPress={() => router.push('/today')}
            style={styles.readButton}
          >
            <Icon
              name="book"
              size={HOME.readIconSize}
              strokeWidth={HOME.readIconStroke}
              color={COLORS.pink}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** "1:24" from seconds. */
function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const circle = (size: number) => ({
  width: size,
  height: size,
  borderRadius: size / 2,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
  },
  topBar: {
    minHeight: HOME.topBarHeight,
    paddingTop: HOME.topBarPaddingTop,
    paddingBottom: HOME.topBarPaddingBottom,
    paddingHorizontal: SPACING.screenX,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HOME.brandGap,
  },
  brandText: {
    ...TYPE.brand,
    color: COLORS.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HOME.headerButtonGap,
  },
  headerButton: {
    width: HOME.headerButtonSize,
    height: HOME.headerButtonSize,
    borderRadius: HOME.headerButtonSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: WHITE_ALPHA.faintBorder,
    backgroundColor: COLORS.surface,
  },
  notificationDot: {
    position: 'absolute',
    top: HOME.dotInset,
    right: HOME.dotInset,
    width: HOME.dotSize,
    height: HOME.dotSize,
    borderRadius: HOME.dotSize / 2,
    borderWidth: HOME.dotBorder,
    borderColor: COLORS.surface,
    backgroundColor: COLORS.pink,
  },
  week: {
    paddingTop: HOME.weekPaddingTop,
    paddingHorizontal: SPACING.screenX,
  },
  weekHeading: {
    minHeight: HOME.weekHeadingHeight,
    justifyContent: 'center',
  },
  weekTitle: {
    ...TYPE.sectionHeading,
    color: COLORS.text,
  },
  weekRow: {
    marginTop: HOME.weekRowMarginTop,
    flexDirection: 'row',
    gap: HOME.dayGap,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: HOME.dayLabelGap,
  },
  dayCircle: {
    width: HOME.daySize,
    height: HOME.daySize,
    borderRadius: HOME.daySize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: HOME.dayRing,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  dayDone: {
    borderWidth: HOME.todayRing,
    borderColor: COLORS.text,
    // The design's faint outer halo around the done day.
    outlineWidth: 1,
    outlineColor: WHITE_ALPHA.todayHalo,
    outlineStyle: 'solid',
  },
  dayLabel: {
    ...TYPE.dayLabel,
    color: COLORS.weekday,
  },
  // Grows to fill the screen, and past it when the content is taller.
  card: {
    flexGrow: 1,
    marginHorizontal: HOME.cardInset,
    marginBottom: HOME.cardInset,
    overflow: 'hidden',
    borderRadius: RADIUS.homeCard,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.cardBorder,
    backgroundColor: COLORS.surface,
  },
  // Rounded top corners come from the card; the bottom edge is straight.
  photoBand: {
    backgroundColor: COLORS.homeCard,
  },
  badge: {
    position: 'absolute',
    top: HOME.badgeInset,
    left: HOME.badgeInset,
    paddingHorizontal: HOME.badgePaddingX,
    paddingVertical: HOME.badgePaddingY,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  badgeText: {
    ...TYPE.badge,
    color: COLORS.white,
  },
  body: {
    flexGrow: 1,
    paddingTop: HOME.bodyPaddingTop,
    paddingHorizontal: HOME.contentInset,
  },
  cardDate: {
    ...TYPE.cardDate,
    color: COLORS.muted,
  },
  cardTitle: {
    ...TYPE.cardTitle,
    marginTop: HOME.dateTitleGap,
    color: COLORS.text,
  },
  verse: {
    ...TYPE.verse,
    marginTop: HOME.titleVerseGap,
    color: COLORS.text,
  },
  reference: {
    marginTop: HOME.rowGap,
    flexDirection: 'row',
    alignItems: 'center',
    gap: HOME.referenceIconGap,
  },
  referenceText: {
    ...TYPE.reference,
    flexShrink: 1,
    color: COLORS.muted,
  },
  tags: {
    marginTop: HOME.rowGap,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: HOME.tagGap,
  },
  tag: {
    minHeight: HOME.tagHeight,
    maxWidth: '100%',
    paddingHorizontal: HOME.tagPaddingX,
    paddingVertical: HOME.tagPaddingY,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: CHIP_GLASS.border,
    backgroundColor: CHIP_GLASS.fill,
  },
  tagWithIcon: {
    gap: HOME.tagIconGap,
    paddingLeft: HOME.tagIconPaddingLeft,
    paddingRight: HOME.tagIconPaddingRight,
  },
  tagText: {
    ...TYPE.tag,
    flexShrink: 1,
    color: WHITE_ALPHA.tagText,
  },
  spacer: {
    flexGrow: 1,
  },
  actions: {
    marginTop: HOME.contentAboveActions,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: HOME.actionGap,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  glassButton: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
    ...SHADOW.glassButton,
  },
  journalButton: circle(HOME.journalButton),
  listenButton: circle(HOME.listenButton),
  readButton: {
    ...circle(HOME.readButton),
    borderWidth: 1,
    borderColor: WHITE_ALPHA.readButtonBorder,
    backgroundColor: COLORS.white,
    ...SHADOW.whiteButton,
  },
});
