import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type FlatListProps,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { PassageText } from '@/components/PassageText';
import { PillButton } from '@/components/PillButton';
import { ReactionBar } from '@/components/ReactionBar';
import { Reveal } from '@/components/Reveal';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StoryArt } from '@/components/StoryArt';
import { StoryProgress } from '@/components/StoryProgress';
import { WhiteCard } from '@/components/WhiteCard';
import { COLORS, LARGE_TEXT, RADIUS, SPACE, STACK_SCREEN, STORIES, TYPE_ROLES } from '@/constants/theme';
import { revealMode, revealTimings, type RevealMode } from '@/content/onboarding';
import {
  bibleHref,
  CARD_REVEAL,
  clampCard,
  progressLabel,
  readerCards,
  readLabel,
  passageImages,
  readerLayout,
  type ReaderCard,
} from '@/content/stories/reader';
import type { Story, StoryRef } from '@/content/stories/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useScreenReader } from '@/hooks/useScreenReader';
import { useStory } from '@/hooks/useStory';
import { storyArt } from '@/services/storyArt';

const WEB = Platform.OS === 'web';

// A Bible story: one white card per passage, swiped sideways, then a final
// card with the Bible references. Opens from the saved text when it can, so
// it reads offline after the first time.
export default function StoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { state, retry } = useStory(typeof slug === 'string' ? slug : undefined);

  if (state.status === 'ready') return <Reader story={state.story} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Bible story" fallback="/stories" />
      <View style={styles.message}>
        {state.status === 'loading' ? (
          <View accessible accessibilityLabel="Loading the story">
            <ActivityIndicator color={COLORS.text} />
          </View>
        ) : (
          <>
            <Text style={styles.messageText} accessibilityLiveRegion="polite">
              {state.status === 'offline'
                ? 'This story needs a connection the first time you open it. Check your connection, then try again.'
                : state.status === 'error'
                  ? 'This story couldn’t be loaded right now. Please try again later.'
                  : state.status === 'unavailable'
                    ? 'Stories aren’t available in this version of the app.'
                    : 'This story isn’t available.'}
            </Text>
            {(state.status === 'offline' || state.status === 'error') && (
              <PillButton label="Try again" variant="secondary" onPress={retry} />
            )}
          </>
        )}
      </View>
    </View>
  );
}

function Reader({ story }: { story: Story }) {
  const { fontScale } = useWindowDimensions();
  const screenReader = useScreenReader();
  const mode = revealMode({ reduceMotion: useReduceMotion(), screenReader, web: WEB });
  const layout = readerLayout({ screenReader, fontScale, web: WEB }, LARGE_TEXT.stackButtonsAt);
  const cards = useMemo(() => readerCards(story), [story]);
  return (
    <View style={styles.screen}>
      <ArtWarmup story={story} />
      {layout === 'paged' ? (
        <PagedReader story={story} cards={cards} mode={mode} />
      ) : (
        <SwipeReader story={story} cards={cards} mode={mode} buttons={layout === 'swipeWithButtons'} />
      )}
    </View>
  );
}

type ReaderProps = { story: Story; cards: ReaderCard[]; mode: RevealMode };

/** Cards side by side, swiped; Previous and Next under them on web. */
function SwipeReader({ story, cards, mode, buttons }: ReaderProps & { buttons: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  // Cards that have come into view: each unfolds the first time.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const list = useRef<FlatList<ReaderCard>>(null);

  const markSeen = useCallback((i: number) => {
    setSeen((s) => (s.has(i) ? s : new Set(s).add(i)));
  }, []);

  const onViewable = useRef<NonNullable<FlatListProps<ReaderCard>['onViewableItemsChanged']>>(({ viewableItems }) => {
    for (const v of viewableItems) if (v.index != null) markSeen(v.index);
  }).current;

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = clampCard(Math.round(e.nativeEvent.contentOffset.x / width), cards.length);
    setIndex(i);
    markSeen(i);
  };

  const go = (to: number) => {
    const i = clampCard(to, cards.length);
    if (i === index) return;
    list.current?.scrollToIndex({ index: i, animated: mode === 'full' });
    setIndex(i);
    markSeen(i);
  };

  return (
    <>
      <ScreenHeader title={story.title} fallback="/stories" />
      <View style={styles.progress}>
        <StoryProgress index={index} count={cards.length} />
      </View>
      <View style={styles.cards} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {height > 0 && (
          <FlatList
            ref={list}
            data={cards}
            keyExtractor={(c) => c.key}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={onScrollEnd}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
            renderItem={({ item, index: i }) => (
              // Each page is the list's height; the card fits its words, and
              // scrolls inside when they need more room.
              <View style={[styles.page, { width, height }]}>
                <View style={styles.cardBox}>
                  <CardBody story={story} card={item} mode={mode} active={seen.has(i)} scroll />
                </View>
              </View>
            )}
          />
        )}
      </View>
      {buttons && <Steps index={index} count={cards.length} stacked={false} onGo={go} />}
      <View style={{ height: insets.bottom + STACK_SCREEN.bottomGap }} />
    </>
  );
}

/**
 * One card at a time on a page that scrolls, for large text and screen
 * readers: the card shows all its words (no scrolling inside), then Previous
 * and Next. Moving on scrolls back to the top and says "3 of 9".
 */
function PagedReader({ story, cards, mode }: ReaderProps) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const page = useRef<ScrollViewInstance>(null);
  const card = cards[index];

  const go = (to: number) => {
    const i = clampCard(to, cards.length);
    if (i === index) return;
    setIndex(i);
    page.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(progressLabel(i, cards.length));
  };

  return (
    <ScrollView ref={page} contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}>
      <ScreenHeader title={story.title} fallback="/stories" />
      <View style={styles.progress}>
        <StoryProgress index={index} count={cards.length} />
      </View>
      {/* Keyed by card, so each unfolds as it appears. */}
      <View key={card.key} style={styles.pagedCard}>
        <CardBody story={story} card={card} mode={mode} active scroll={false} />
      </View>
      <Steps index={index} count={cards.length} stacked={fontScale >= LARGE_TEXT.stackButtonsAt} onGo={go} />
    </ScrollView>
  );
}

function Steps({ index, count, stacked, onGo }: { index: number; count: number; stacked: boolean; onGo: (i: number) => void }) {
  return (
    <View style={[styles.steps, stacked && styles.stepsStacked]}>
      <PillButton
        label="Previous"
        variant="secondary"
        disabled={index === 0}
        onPress={() => onGo(index - 1)}
        style={!stacked && styles.step}
      />
      <PillButton
        label="Next"
        disabled={index === count - 1}
        onPress={() => onGo(index + 1)}
        style={!stacked && styles.step}
      />
    </View>
  );
}

/**
 * The story's one passage picture, loaded (and saved to the disk cache) as
 * soon as the story opens, so it is there offline even if that card is never
 * reached now. Invisible and hidden from screen readers.
 */
function ArtWarmup({ story }: { story: Story }) {
  return (
    <View style={styles.warmup} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      {passageImages(story).map((file) => (
        <StoryArt key={file} art={storyArt(story.slug, file, story.version)} style={styles.warmupArt} />
      ))}
    </View>
  );
}

function CardBody({ story, card, mode, active, scroll }: CardProps & { card: ReaderCard; scroll: boolean }) {
  return card.kind === 'passage' ? (
    <PassageCard story={story} card={card} mode={mode} active={active} scroll={scroll} />
  ) : (
    <EndCard story={story} mode={mode} active={active} scroll={scroll} />
  );
}

/** The card's content, scrolling inside it (swipe) or at full length (paged). */
function CardScroll({ scroll, children }: { scroll: boolean; children: ReactNode }) {
  if (!scroll) return <View style={styles.cardContent}>{children}</View>;
  return (
    <ScrollView style={styles.cardScroll} contentContainerStyle={styles.cardContent} nestedScrollEnabled>
      {children}
    </ScrollView>
  );
}

type CardProps = { story: Story; mode: RevealMode; active: boolean; scroll: boolean };

function PassageCard({ story, card, mode, active, scroll }: CardProps & { card: Extract<ReaderCard, { kind: 'passage' }> }) {
  const t = revealTimings(CARD_REVEAL, mode);
  const { passage } = card;
  return (
    <WhiteCard style={styles.card}>
      <CardScroll scroll={scroll}>
        {passage.image && (
          <View style={styles.artFrame}>
            <Reveal timing={t.image} mode={mode} active={active}>
              <StoryArt
                art={storyArt(story.slug, passage.image, story.version)}
                alt={passage.alt ?? undefined}
                style={styles.art}
              />
            </Reveal>
          </View>
        )}
        <Reveal timing={t.text} mode={mode} active={active}>
          <PassageText text={passage.text} style={styles.passage} />
        </Reveal>
      </CardScroll>
    </WhiteCard>
  );
}

function EndCard({ story, mode, active, scroll }: CardProps) {
  const router = useRouter();
  const t = revealTimings(CARD_REVEAL, mode);
  return (
    <WhiteCard style={styles.card}>
      <CardScroll scroll={scroll}>
        <Reveal timing={t.text} mode={mode} active={active} style={styles.endText}>
          <Text style={styles.overline}>{story.referenceLabel}</Text>
          <Text style={styles.endTitle} accessibilityRole="header">
            Read it in your Bible
          </Text>
          <Text style={styles.endBody}>
            This story retells {refList(story.refs)}. Read the passage in the King James Version.
          </Text>
        </Reveal>
        <Reveal timing={t.footer} mode={mode} active={active} style={styles.refs}>
          {story.refs.map((ref) => (
            <PillButton key={`${ref.book}-${ref.chapter}-${ref.verse}`} label={readLabel(ref)} onPress={() => router.push(bibleHref(ref))} />
          ))}
        </Reveal>
        <Reveal timing={t.footer} mode={mode} active={active}>
          <ReactionBar story={story} />
        </Reveal>
      </CardScroll>
    </WhiteCard>
  );
}

/** "Luke 15" or "Ruth 1 and Ruth 2". */
function refList(refs: StoryRef[]): string {
  const labels = refs.map((r) => r.label);
  return labels.length <= 1 ? (labels[0] ?? '') : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  progress: {
    paddingHorizontal: STORIES.readerCardMargin,
    paddingVertical: STORIES.progressMarginY,
  },
  cards: {
    flex: 1,
  },
  page: {
    paddingHorizontal: STORIES.readerCardMargin,
    paddingVertical: SPACE.sm,
  },
  cardBox: {
    flexShrink: 1,
    maxHeight: '100%',
  },
  card: {
    flexShrink: 1,
    overflow: 'hidden',
  },
  cardScroll: {
    flexGrow: 0,
  },
  pagedCard: {
    paddingHorizontal: STORIES.readerCardMargin,
  },
  warmup: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  warmupArt: {
    width: 1,
  },
  cardContent: {
    padding: STORIES.readerCardPadding,
    gap: STORIES.readerTextGap,
  },
  artFrame: {
    borderRadius: RADIUS.image,
    overflow: 'hidden',
  },
  art: {
    borderRadius: 0,
  },
  passage: {
    ...TYPE_ROLES.scripture,
    color: COLORS.ink,
  },
  endText: {
    gap: SPACE.sm,
  },
  overline: {
    ...TYPE_ROLES.overline,
    color: COLORS.accentOnLight,
  },
  endTitle: {
    ...TYPE_ROLES.h2,
    color: COLORS.ink,
  },
  endBody: {
    ...TYPE_ROLES.body,
    color: COLORS.inkMuted,
  },
  refs: {
    gap: STORIES.refGap,
  },
  steps: {
    flexDirection: 'row',
    gap: STORIES.stepGap,
    paddingHorizontal: STORIES.readerCardMargin,
    marginTop: STORIES.stepMarginTop,
  },
  stepsStacked: {
    flexDirection: 'column-reverse',
  },
  step: {
    flex: 1,
  },
  message: {
    padding: SPACE.screen,
    gap: SPACE.lg,
  },
  messageText: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
  },
});
