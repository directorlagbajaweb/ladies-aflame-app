import { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, FlatList, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { GlowHero } from '@/components/GlowHero';
import { NextStoryCard } from '@/components/NextStoryCard';
import { PillButton } from '@/components/PillButton';
import { Reveal } from '@/components/Reveal';
import { StoryCard } from '@/components/StoryCard';
import { useTabBarSpace } from '@/components/TabBar';
import { COLORS, SPACE, STORIES, TYPE_ROLES } from '@/constants/theme';
import { revealMode, type RevealMode } from '@/content/onboarding';
import { listRevealTiming } from '@/content/stories/reader';
import { formatStoryDate, LAUNCH_DATE, localDateKey, nextReleaseDate, SCHEDULE_LINE } from '@/content/stories/schedule';
import type { ReactionCounts } from '@/content/stories/reactions';
import type { StorySummary } from '@/content/stories/types';
import { storiesForList, teaserState } from '@/content/stories/visibility';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useScreenReader } from '@/hooks/useScreenReader';
import { useStories } from '@/hooks/useStories';

// Bible stories: the hero, the next story locked at the top, then the
// released stories, newest first. Works offline from the saved list once it
// has loaded once. Text sits below the glow, on the dark base.
export default function StoriesScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { available, index, loading, refreshing, failed, now, refresh } = useStories();
  const mode = revealMode({
    reduceMotion: useReduceMotion(),
    screenReader: useScreenReader(),
    web: Platform.OS === 'web',
  });
  // Each card fades up the first time it appears, not again when scrolled back to.
  const shown = useRef(new Set<string>());

  const stories = useMemo(() => storiesForList(index?.stories ?? []), [index]);
  const teaser = teaserState(index?.next ?? null, stories, now);
  const todayKey = localDateKey(now);

  const header = (
    <View>
      <GlowHero image="stories-hero" style={{ paddingTop: insets.top }} />
      <View style={styles.intro}>
        <Text style={styles.title} accessibilityRole="header">
          Bible stories
        </Text>
        <Text style={styles.body}>{SCHEDULE_LINE}</Text>
        {failed && index && (
          <Text style={styles.notice} accessibilityLiveRegion="polite">
            {failed === 'offline'
              ? 'You’re offline. These are the stories saved on your phone.'
              : 'New stories couldn’t be loaded right now. These are the stories saved on your phone.'}
          </Text>
        )}
      </View>
      {teaser.kind !== 'none' && (
        <Reveal timing={listRevealTiming(0)} mode={mode} style={styles.next}>
          <NextStoryCard teaser={teaser.teaser} label={teaser.label} />
        </Reveal>
      )}
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      data={available ? stories : []}
      keyExtractor={(s) => s.slug}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Empty
          available={available}
          loading={loading}
          failed={index ? null : failed}
          hasTeaser={teaser.kind !== 'none'}
          now={now}
          todayKey={todayKey}
          onRetry={refresh}
        />
      }
      ItemSeparatorComponent={Gap}
      contentContainerStyle={{ paddingBottom: tabBarSpace + SPACE.xl }}
      refreshControl={
        available ? (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.text} colors={[COLORS.accent]} />
        ) : undefined
      }
      renderItem={({ item, index: i }) => (
        <Item
          story={item}
          date={formatStoryDate(item.releaseDate, todayKey)}
          counts={index?.counts[item.slug]}
          mode={mode}
          position={i}
          shown={shown.current}
          onPress={() => router.push({ pathname: '/story/[slug]', params: { slug: item.slug } })}
        />
      )}
    />
  );
}

function Item({
  story,
  date,
  counts,
  mode,
  position,
  shown,
  onPress,
}: {
  story: StorySummary;
  date: string;
  counts?: ReactionCounts;
  mode: RevealMode;
  position: number;
  shown: Set<string>;
  onPress: () => void;
}) {
  // Decided once, when the card first mounts.
  const firstTime = useRef(!shown.has(story.slug)).current;
  useEffect(() => {
    shown.add(story.slug);
  }, [shown, story.slug]);
  return (
    <Reveal timing={listRevealTiming(position + 1)} mode={firstTime ? mode : 'none'} style={styles.item}>
      <StoryCard story={story} date={date} counts={counts} onPress={onPress} />
    </Reveal>
  );
}

function Empty({
  available,
  loading,
  failed,
  hasTeaser,
  now,
  todayKey,
  onRetry,
}: {
  available: boolean;
  loading: boolean;
  failed: 'offline' | 'server' | null;
  hasTeaser: boolean;
  now: number;
  todayKey: string;
  onRetry: () => void;
}) {
  if (!available) {
    return <Text style={styles.message}>Stories aren’t available in this version of the app.</Text>;
  }
  if (loading) {
    return (
      <View style={styles.loading} accessible accessibilityLabel="Loading stories">
        <ActivityIndicator color={COLORS.text} />
      </View>
    );
  }
  if (failed) {
    return (
      <View style={styles.messageBox}>
        <Text style={styles.messageText} accessibilityLiveRegion="polite">
          {failed === 'offline'
            ? 'The stories need a connection the first time. Check your connection, then try again.'
            : 'The stories couldn’t be loaded right now. Please try again later.'}
        </Text>
        <PillButton label="Try again" variant="secondary" onPress={onRetry} />
      </View>
    );
  }
  if (hasTeaser) return null;
  const first = localDateKey(now) < LAUNCH_DATE || nextReleaseDate(now) === LAUNCH_DATE;
  return (
    <Text style={styles.message}>
      {first
        ? `The first stories arrive on ${formatStoryDate(LAUNCH_DATE, todayKey)}.`
        : 'No stories yet. Pull down to check again.'}
    </Text>
  );
}

function Gap() {
  return <View style={{ height: STORIES.cardGap }} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  intro: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.sm,
    marginBottom: SPACE.xl,
  },
  title: {
    ...TYPE_ROLES.h1,
    color: COLORS.text,
  },
  body: {
    ...TYPE_ROLES.body,
    color: COLORS.textSoft,
  },
  notice: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.blush,
  },
  next: {
    marginHorizontal: SPACE.screen,
    marginBottom: STORIES.cardGap,
  },
  item: {
    marginHorizontal: SPACE.screen,
  },
  loading: {
    paddingVertical: SPACE.xl,
    alignItems: 'center',
  },
  messageBox: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.lg,
  },
  messageText: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
  },
  message: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
    paddingHorizontal: SPACE.screen,
  },
});
