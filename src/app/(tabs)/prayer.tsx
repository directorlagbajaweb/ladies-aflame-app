import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import {
  COLORS,
  DISABLED_OPACITY,
  GLASS,
  PRAYER,
  RADIUS,
  SHADOW,
  SPACING,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import { DAY_1 } from '@/content/day1';
import { markDayDone, toDateKey } from '@/services/streak';

export default function PrayerScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const day = DAY_1;

  // Opening Prayer (by tab, or from Home's buttons) counts today for the streak.
  useFocusEffect(
    useCallback(() => {
      markDayDone(toDateKey(new Date()));
    }, [])
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + PRAYER.screenPaddingTop,
          paddingBottom: tabBarSpace + PRAYER.bottomGap,
        },
      ]}
    >
      <View>
        <Text style={styles.title} accessibilityRole="header">
          Today&apos;s Prayer
        </Text>
        <Text style={styles.subtitle}>
          Day {day.day} · {day.date}
        </Text>
      </View>

      <View style={styles.orb}>
        <View style={styles.orbRing} />
        <View style={styles.orbInner}>
          <Icon name="flame" size={PRAYER.flameSize} color={COLORS.pink} />
        </View>
      </View>

      <Text style={styles.prayerTitle}>{day.theme}</Text>

      {/* No audio yet: the player is shown disabled, with no progress. */}
      <View style={styles.player}>
        <Pressable
          disabled
          accessibilityRole="button"
          accessibilityLabel="Audio not available yet"
          accessibilityState={{ disabled: true }}
          style={styles.playButton}
        >
          <Icon name="play" size={PRAYER.playIconSize} color={COLORS.onWhite} />
        </Pressable>
        <View style={styles.trackWrap}>
          <View style={styles.track} />
          <View style={styles.times}>
            <Text style={styles.time}>0:00</Text>
            <Text style={styles.time}>{day.audioDuration}</Text>
          </View>
        </View>
      </View>

      {/* Never cut off: no line limit, and the whole screen scrolls. */}
      <Text style={styles.declaration}>{day.declaration}</Text>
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
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
  subtitle: {
    ...TYPE.subtitle,
    marginTop: PRAYER.subtitleGap,
    color: COLORS.gold,
  },
  orb: {
    alignSelf: 'center',
    width: PRAYER.orbSize,
    height: PRAYER.orbSize,
    marginTop: PRAYER.orbMarginTop,
    padding: PRAYER.orbPadding,
    borderRadius: PRAYER.orbSize / 2,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: WHITE_ALPHA.orbFill,
    boxShadow: PRAYER.orbShadow,
  },
  orbRing: {
    position: 'absolute',
    top: PRAYER.orbRingInset,
    right: PRAYER.orbRingInset,
    bottom: PRAYER.orbRingInset,
    left: PRAYER.orbRingInset,
    borderRadius: PRAYER.orbSize / 2,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.orbRing,
  },
  orbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: PRAYER.orbSize / 2,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.orbRing,
    backgroundColor: WHITE_ALPHA.orbInnerFill,
  },
  prayerTitle: {
    ...TYPE.prayerTitle,
    marginTop: PRAYER.titleMarginTop,
    color: COLORS.text,
    textAlign: 'center',
  },
  player: {
    marginTop: PRAYER.playerMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    gap: PRAYER.playerGap,
  },
  playButton: {
    width: PRAYER.playButton,
    height: PRAYER.playButton,
    borderRadius: PRAYER.playButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    opacity: DISABLED_OPACITY,
    ...SHADOW.whiteButton,
  },
  trackWrap: {
    flex: 1,
  },
  track: {
    height: PRAYER.trackHeight,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
  },
  times: {
    marginTop: PRAYER.timesMarginTop,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  time: {
    ...TYPE.time,
    color: COLORS.muted,
  },
  declaration: {
    ...TYPE.declaration,
    marginTop: PRAYER.declarationMarginTop,
    color: WHITE_ALPHA.declaration,
    textAlign: 'center',
  },
});
