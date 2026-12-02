import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/LogoMark';
import { ScriptureText } from '@/components/ScriptureText';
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
import { homeGradientHeight } from '@/utils/homeLayout';

// The design's pink dot on the bell means something new is waiting. Nothing
// is yet, so it is hidden; set this to true to bring it back.
const SHOW_BELL_DOT = false;

// The same photo every day for now.
// TEMP: source and licence unverified (from Figma Make). See RELEASE-CHECKLIST.md.
const CARD_PHOTO = require('../../../assets/images/home-card.jpg');

// Header buttons are 42px; this brings their tap area to 44px.
const HEADER_HIT_SLOP = (44 - HOME.headerButtonSize) / 2;

// Day badge height at normal text size (1px borders included). With large
// text it is measured instead.
const BADGE_HEIGHT = HOME.badgePaddingY * 2 + TYPE.badge.lineHeight + 2;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  // The card fills the rest of the screen. When large text makes the content
  // taller than that, the whole page scrolls instead of anything overlapping.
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

// The real week, Monday to Sunday. A day is done when Prayer was opened that day.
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

// Fills the card, cropped from the top so the head and hands stay in view,
// with an even dark wash over it.
// The card's own #151313 shows while it loads. Decorative, so it is hidden
// from screen readers (aria-hidden on web).
function CardPhoto() {
  return (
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
        contentPosition="top center"
        accessible={false}
      />
      <View style={styles.photoWash} />
    </View>
  );
}

// Darkens the bottom of the card so the verse and buttons read clearly. The
// stops follow the design's gradient curve over the given height (430px, or
// more when large text makes the content taller).
function CardGradient({ height }: { height: number }) {
  return (
    <Svg style={styles.gradient} width="100%" height={height} pointerEvents="none">
      <Defs>
        <LinearGradient id="homeCardFade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLORS.overlay} stopOpacity={0} />
          <Stop offset="0.1" stopColor={COLORS.overlay} stopOpacity={0.16} />
          <Stop offset="0.37" stopColor={COLORS.overlay} stopOpacity={0.79} />
          <Stop offset="0.67" stopColor={COLORS.overlay} stopOpacity={0.97} />
          <Stop offset="1" stopColor={COLORS.overlay} stopOpacity={0.97} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#homeCardFade)" />
    </Svg>
  );
}

function DevotionalCard() {
  const { dateKey, day, devotional, isPreview } = useToday();
  // Switching tabs this way updates the tab state, so the floating bar
  // highlights the tab that opens.
  const router = useRouter();
  const { fontScale } = useWindowDimensions();

  // The card ends 12px above the screen bottom and runs behind the tab bar, so
  // the buttons sit a fixed gap above the bar (which moves up on phones with a
  // tall bottom inset).
  const actionsBottom = useTabBarSpace() - HOME.cardInset + HOME.actionsAboveBar;

  // The verse may grow upward until just below the Day badge.
  const [badgeHeight, setBadgeHeight] = useState(BADGE_HEIGHT);
  const contentTop = HOME.badgeInset + badgeHeight + HOME.verseTopGap;

  // The verse area is never squeezed below two lines, nor below the height the
  // verse needs at 80%. When that is more than the screen has room for, the
  // page scrolls instead of the verse.
  const [minScaleHeight, setMinScaleHeight] = useState(0);
  const onMinScaleHeight = useCallback((h: number) => setMinScaleHeight(h), []);
  const verseMinHeight = Math.max(
    TYPE.verse.lineHeight * fontScale * HOME.verseMinLines,
    minScaleHeight
  );

  // The gradient always covers the verse, reference, tags and buttons.
  const [verseHeight, setVerseHeight] = useState(0);
  const onVerseHeight = useCallback((h: number) => setVerseHeight(h), []);
  const [belowVerseHeight, setBelowVerseHeight] = useState(0);
  const gradientHeight = homeGradientHeight(verseHeight + belowVerseHeight);

  return (
    <View style={styles.card}>
      <CardPhoto />
      <CardGradient height={gradientHeight} />

      <View style={styles.badge} onLayout={(e) => setBadgeHeight(e.nativeEvent.layout.height)}>
        <Text style={styles.badgeText}>
          Day {day} of {DAYS_IN_YEAR}
          {/* TEMP DEV: a day chosen with About > Preview a day. */}
          {__DEV__ && isPreview && ' · Preview'}
        </Text>
      </View>

      <View style={[styles.content, { paddingTop: contentTop }]}>
        <View style={[styles.verseArea, { minHeight: verseMinHeight }]}>
          {/* Never cut off: grows upward, shrinks to 80%, then the page scrolls.
              The verse sits in an absolute layer, so its full-size height never
              stretches the area; only the free space and the minimum set it. */}
          <View style={StyleSheet.absoluteFill}>
            <ScriptureText
              text={devotional.verse.text}
              style={styles.verse}
              minScale={HOME.verseMinScale}
              header={
                <View style={styles.cardHeader}>
                  <Text style={styles.cardDate}>{formatLongDate(fromDateKey(dateKey).getTime())}</Text>
                  <Text style={styles.cardTitle} accessibilityRole="header">
                    {devotional.title}
                  </Text>
                </View>
              }
              onTextHeight={onVerseHeight}
              onMinScaleHeight={onMinScaleHeight}
            />
          </View>
        </View>

        {/* Reference, tags and buttons stack in normal flow, so they can
            never overlap; the bottom padding keeps the buttons above the bar. */}
        <View
          style={{ paddingBottom: actionsBottom }}
          onLayout={(e) => setBelowVerseHeight(e.nativeEvent.layout.height)}
        >
          <View style={styles.reference}>
            <Icon name="book" size={HOME.referenceIconSize} color={WHITE_ALPHA.reference} />
            <Text style={styles.referenceText}>{devotional.verse.reference}</Text>
          </View>
          {(devotional.reading || devotional.audio) && (
            <View style={styles.tags}>
              {devotional.reading && (
                <View style={styles.tag} accessible accessibilityLabel={`Bible reading, ${devotional.reading.reference}`}>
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

          <View style={styles.actions}>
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
              accessibilityLabel="Declaration"
              onPress={() => router.navigate('/prayer')}
              style={styles.declarationButton}
            >
              <Icon
                name="pray"
                size={HOME.declarationIconSize}
                strokeWidth={HOME.declarationStroke}
                color={COLORS.pink}
              />
            </Pressable>
          </View>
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
  // Grows to fill the screen, and past it with large text (never shrinks
  // below its content).
  card: {
    flexGrow: 1,
    marginHorizontal: HOME.cardInset,
    marginBottom: HOME.cardInset,
    overflow: 'hidden',
    borderRadius: RADIUS.homeCard,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.cardBorder,
    backgroundColor: COLORS.homeCard,
  },
  photoWash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.overlay,
    opacity: HOME.photoWashOpacity,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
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
  content: {
    flexGrow: 1,
    paddingHorizontal: HOME.contentInset,
  },
  verseArea: {
    flexGrow: 1,
  },
  cardHeader: {
    maxWidth: HOME.verseMaxWidth,
    paddingBottom: HOME.titleVerseGap,
    gap: HOME.dateTitleGap,
  },
  cardDate: {
    ...TYPE.cardDate,
    color: WHITE_ALPHA.reference,
  },
  cardTitle: {
    ...TYPE.cardTitle,
    color: COLORS.white,
  },
  verse: {
    ...TYPE.verse,
    maxWidth: HOME.verseMaxWidth,
    color: COLORS.verse,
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
    color: WHITE_ALPHA.reference,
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
  actions: {
    marginTop: HOME.contentAboveActions,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: HOME.actionGap,
  },
  glassButton: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
    ...SHADOW.glassButton,
  },
  journalButton: circle(HOME.journalButton),
  listenButton: circle(HOME.listenButton),
  declarationButton: {
    ...circle(HOME.declarationButton),
    borderWidth: 1,
    borderColor: WHITE_ALPHA.declarationBorder,
    backgroundColor: COLORS.white,
    ...SHADOW.whiteButton,
  },
});
