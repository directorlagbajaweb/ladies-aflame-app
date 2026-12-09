import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { GlowHero } from '@/components/GlowHero';
import { Icon } from '@/components/Icon';
import { ReadMoreText } from '@/components/ReadMoreText';
import {
  COLORS,
  DISABLED_OPACITY,
  PRAYER,
  RADIUS,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { fromDateKey } from '@/content/devotionals/today';
import { AUDIO_ENABLED } from '@/content/features';
import { useCountToday } from '@/hooks/useCountToday';
import { useToday } from '@/hooks/useToday';
import { formatDuration, formatLongDate } from '@/utils/date';
import { titleStyle } from '@/utils/titleStyle';

// Shown instead of a length while the day has no audio.
const NO_LENGTH = '–:––';

// The day's prayer, pushed over Home (from the Listen pill on today's verse
// card, shown once the day has audio) so Back returns there. The audio player
// will live here. While audio is off (AUDIO_ENABLED), this route opens Read
// for the same day instead, replacing itself so Back still returns to Home.
export default function PrayerRoute() {
  if (!AUDIO_ENABLED) return <Redirect href="/today" />;
  return <PrayerScreen />;
}

function PrayerScreen() {
  const insets = useSafeAreaInsets();
  const { dateKey, day, devotional } = useToday();
  const audio = devotional.audio;

  // Opening Prayer counts today for the streak.
  useCountToday();
  const { fontScale } = useWindowDimensions();
  // Steps down and stops growing at large text, so no word breaks mid-word.
  const heading = titleStyle(fontScale);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      {/* No warm spot, so the text is readable on all of the glow. Static:
          nothing moves, so Reduce Motion needs no change. */}
      <GlowHero warm={false}>
        <View style={[styles.hero, { paddingTop: insets.top }]}>
          <BackButton fallback="/" />
          <Text style={styles.overline}>Today&apos;s prayer</Text>
          <Text
            style={[heading.style, styles.title]}
            accessibilityRole="header"
            maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
          >
            {devotional.title}
          </Text>
          <Text style={styles.date}>
            Day {day} · {formatLongDate(fromDateKey(dateKey).getTime())}
          </Text>
        </View>
      </GlowHero>

      <View style={styles.body}>
        {/* No audio exists yet: the player is shown disabled, with no progress
            and no length. Playing audio is for a later step. */}
        <View style={styles.player}>
          <Pressable
            disabled
            accessibilityRole="button"
            accessibilityLabel="Play, audio not available yet"
            accessibilityState={{ disabled: true }}
            style={styles.playButton}
          >
            <Icon name="play" size={PRAYER.playIconSize} color={COLORS.onAccent} />
          </Pressable>
          <View style={styles.playerText}>
            <Text style={styles.playerLabel}>
              {audio ? 'Listen to the prayer' : 'Audio not available yet'}
            </Text>
            <View style={styles.track} />
            <View
              style={styles.times}
              accessible
              accessibilityLabel={
                audio ? `Length ${formatDuration(audio.seconds)}` : 'Audio length not available'
              }
            >
              <Text style={styles.time}>0:00</Text>
              <Text style={styles.time}>{audio ? formatDuration(audio.seconds) : NO_LENGTH}</Text>
            </View>
          </View>
        </View>

        {/* In the white card, as on Read: a long prayer collapses with Read
            more, and screen readers always get all of it. */}
        <View style={styles.prayer}>
          <ReadMoreText paragraphs={devotional.prayer} paragraphGap={PRAYER.paragraphGap} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  hero: {
    paddingHorizontal: SPACE.screen,
    paddingBottom: PRAYER.heroPaddingBottom,
    gap: PRAYER.heroLineGap,
  },
  overline: {
    ...TYPE_ROLES.overline,
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  title: {
    color: COLORS.text,
  },
  date: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.text,
  },
  body: {
    paddingTop: SPACE.sm,
    paddingHorizontal: SPACE.screen,
  },
  player: {
    padding: PRAYER.playerPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: PRAYER.playerGap,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  playButton: {
    width: PRAYER.playButton,
    height: PRAYER.playButton,
    borderRadius: PRAYER.playButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    opacity: DISABLED_OPACITY,
  },
  playerText: {
    flex: 1,
  },
  playerLabel: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
  },
  track: {
    height: PRAYER.trackHeight,
    marginTop: PRAYER.trackMarginTop,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
  },
  times: {
    marginTop: PRAYER.timesMarginTop,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  time: {
    ...TYPE_ROLES.caption,
    color: COLORS.muted,
  },
  prayer: {
    marginTop: PRAYER.sectionGap,
  },
});
