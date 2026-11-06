import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { COLORS, HOME, RADIUS, SPACING, TYPE, WHITE_ALPHA } from '@/constants/theme';

// Fixed for now: Friday is the only day done. Real progress comes later.
const WEEK = [
  { label: 'M', name: 'Monday', done: false },
  { label: 'T', name: 'Tuesday', done: false },
  { label: 'W', name: 'Wednesday', done: false },
  { label: 'T', name: 'Thursday', done: false },
  { label: 'F', name: 'Friday', done: true },
  { label: 'S', name: 'Saturday', done: false },
  { label: 'S', name: 'Sunday', done: false },
];

// Header buttons are 42px; this brings their tap area to 44px.
const HEADER_HIT_SLOP = (44 - HOME.headerButtonSize) / 2;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Header />
      <Week />
      <View style={styles.card}>
        <CardGradient />
      </View>
    </View>
  );
}

function Header() {
  return (
    <View style={styles.topBar}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Icon name="flame" size={HOME.logoIconSize} color={COLORS.logoMark} />
        </View>
        <Text style={styles.brandText} accessibilityRole="header">
          Ladies Aflame
        </Text>
      </View>

      <View style={styles.headerActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          hitSlop={HEADER_HIT_SLOP}
          style={styles.headerButton}
        >
          <Icon name="search" size={HOME.headerIconSize} color={COLORS.text} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          hitSlop={HEADER_HIT_SLOP}
          style={styles.headerButton}
        >
          <Icon name="bell" size={HOME.headerIconSize} color={COLORS.text} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>
    </View>
  );
}

function Week() {
  const done = WEEK.filter((d) => d.done).map((d) => d.name);
  const summary = done.length ? `Done: ${done.join(', ')}` : 'No days done yet';

  return (
    <View style={styles.week}>
      <View style={styles.weekHeading}>
        <Text style={styles.weekTitle} accessibilityRole="header">
          This week
        </Text>
      </View>
      <View style={styles.weekRow} accessible accessibilityLabel={summary}>
        {WEEK.map((day, i) => (
          <View key={i} style={styles.day}>
            <View style={[styles.dayCircle, day.done && styles.dayDone]}>
              {day.done && <Icon name="check" size={HOME.checkSize} color={COLORS.white} />}
            </View>
            <Text style={styles.dayLabel}>{day.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// Darkens the bottom of the card so the verse and buttons read clearly.
// The stops follow the design's gradient curve within the bottom 430px.
function CardGradient() {
  return (
    <Svg style={styles.gradient} width="100%" height={HOME.gradientHeight} pointerEvents="none">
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    height: HOME.topBarHeight,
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
  logo: {
    width: HOME.logoSize,
    height: HOME.logoSize,
    borderRadius: HOME.logoRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pink,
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
    borderColor: WHITE_ALPHA.headerButtonBorder,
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
    height: HOME.weekHeadingHeight,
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
  card: {
    flex: 1,
    marginHorizontal: HOME.cardInset,
    marginBottom: HOME.cardInset,
    overflow: 'hidden',
    borderRadius: RADIUS.homeCard,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.cardBorder,
    backgroundColor: COLORS.homeCard,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
