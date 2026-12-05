import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/Icon';
import {
  COLORS,
  HOME,
  RADIUS,
  SPACE,
  TAP_TARGET,
  TYPE_ROLES,
  WHITE_CARD,
} from '@/constants/theme';
import { DAYS_IN_YEAR, type Devotional } from '@/content/devotionals';
import {
  PAST_CARD_HINT,
  pastCardLabel,
  TODAY_CARD_HINT,
  todayCardLabel,
} from '@/content/devotionals/carousel';
import { formatDuration } from '@/utils/date';
import { cardVerseStyle } from '@/utils/homeLayout';

type TodayProps = {
  devotional: Devotional;
  /** TEMP DEV: a day chosen with About > Preview a day. */
  isPreview: boolean;
  onPress: () => void;
  /** Opens Prayer. The Listen pill shows only when the day has audio. */
  onListen: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Today's devotional on the white card: the label row, a quote mark, the
 * title, the KJV verse and its reference. The card opens Read; the Listen
 * pill, a separate button, opens Prayer. No line limits: the card grows.
 */
export function TodayCard({ devotional, isPreview, onPress, onListen, style }: TodayProps) {
  return (
    <View style={[styles.card, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={todayCardLabel(devotional)}
        accessibilityHint={TODAY_CARD_HINT}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.labelRow}>
          <Text style={styles.overline}>Today&apos;s verse</Text>
          <Text style={styles.dayText}>
            Day {devotional.day} of {DAYS_IN_YEAR}
            {__DEV__ && isPreview && ' · Preview'}
          </Text>
        </View>
        <Icon name="quote" size={HOME.quoteSize} color={COLORS.accentOnLight} />
        <Text style={styles.title}>{devotional.title}</Text>
        <Text style={[styles.verse, cardVerseStyle(devotional.verse.text)]}>
          {devotional.verse.text}
        </Text>
        <Text style={styles.reference}>{devotional.verse.reference}</Text>
      </Pressable>
      {devotional.audio && (
        <View style={styles.listenRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Listen, ${formatDuration(devotional.audio.seconds)}`}
            onPress={onListen}
            style={({ pressed }) => [styles.listen, pressed && styles.listenPressed]}
          >
            <Icon name="headphones" size={HOME.listenIconSize} color={COLORS.onAccent} />
            <Text style={styles.listenText}>Listen</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

type PastProps = {
  devotional: Devotional;
  /** The day before today: labelled "Yesterday"; earlier days show their date. */
  yesterday: boolean;
  /** "12 January", for days before yesterday. */
  date: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** A past day's devotional, short: its title and reference. Opens Read for that day. */
export function PastCard({ devotional, yesterday, date, onPress, style }: PastProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pastCardLabel(devotional, yesterday)}
      accessibilityHint={PAST_CARD_HINT}
      onPress={onPress}
      style={({ pressed }) => [styles.card, styles.main, pressed && styles.pressed, style]}
    >
      <View style={styles.labelRow}>
        <Text style={styles.overline}>{yesterday ? 'Yesterday' : date}</Text>
        <Text style={styles.dayText}>Day {devotional.day}</Text>
      </View>
      <Text style={styles.pastTitle}>{devotional.title}</Text>
      <Text style={styles.reference}>{devotional.verse.reference}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...WHITE_CARD,
    overflow: 'hidden',
  },
  // The part that opens Read: the whole card when there is no Listen pill.
  main: {
    flexGrow: 1,
    padding: HOME.cardPadding,
    gap: HOME.cardRowGap,
  },
  pressed: {
    backgroundColor: COLORS.whitePressed,
  },
  // Wraps with large text, so the day never squeezes the label.
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: SPACE.sm,
  },
  overline: {
    ...TYPE_ROLES.overline,
    flexShrink: 1,
    color: COLORS.ink,
  },
  dayText: {
    ...TYPE_ROLES.caption,
    color: COLORS.inkMuted,
  },
  title: {
    ...TYPE_ROLES.h2,
    color: COLORS.ink,
  },
  pastTitle: {
    ...TYPE_ROLES.h3,
    color: COLORS.ink,
  },
  verse: {
    ...TYPE_ROLES.verse,
    color: COLORS.ink,
  },
  reference: {
    ...TYPE_ROLES.label,
    color: COLORS.inkMuted,
  },
  listenRow: {
    paddingHorizontal: HOME.cardPadding,
    paddingBottom: HOME.cardPadding,
    flexDirection: 'row',
  },
  listen: {
    minHeight: TAP_TARGET,
    paddingHorizontal: HOME.listenPaddingX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
  },
  listenPressed: {
    backgroundColor: COLORS.accentPressed,
  },
  listenText: {
    ...TYPE_ROLES.label,
    color: COLORS.onAccent,
  },
});
