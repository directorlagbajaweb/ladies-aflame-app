import { useRef, type ReactNode } from 'react';
import {
  Animated,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useRouter } from 'expo-router';

import { LockedDayCard } from '@/components/LockedDayCard';
import { TodayCard, YesterdayCard } from '@/components/VerseCard';
import { HOME, SPACE } from '@/constants/theme';
import { getDevotional } from '@/content/devotionals';
import { carouselDays, carouselOrder } from '@/content/devotionals/carousel';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useToday } from '@/hooks/useToday';

type Props = {
  /** A vertical stack instead (large text, screen reader): today, then yesterday and tomorrow. */
  stacked: boolean;
};

/**
 * Home's verse cards: yesterday, today and a locked tomorrow, which days
 * from carouselDays(). Side by side, it opens centred on today, snaps one
 * card at a time, and the cards either side are a little smaller and faded.
 * With Reduce Motion nothing scales or fades and it doesn't snap.
 */
export function VerseCarousel({ stacked }: Props) {
  const router = useRouter();
  const { dateKey, devotional, isPreview, previewDay } = useToday();
  const days = carouselDays(dateKey, previewDay);
  const yesterday = days.yesterday && getDevotional(days.yesterday.day);

  const today = (
    <TodayCard
      devotional={devotional}
      isPreview={isPreview}
      // Over Home, so Back returns here.
      onPress={() => router.push('/today')}
      onListen={() => router.push('/prayer')}
      style={styles.fill}
    />
  );
  const yesterdayCard = yesterday ? (
    <YesterdayCard
      devotional={yesterday}
      onPress={() =>
        router.push({ pathname: '/today', params: { day: String(yesterday.day) } })
      }
      style={styles.fill}
    />
  ) : null;
  const tomorrow = days.tomorrow ? <LockedDayCard style={styles.fill} /> : null;

  if (stacked) {
    return (
      <View style={styles.stack}>
        {today}
        {yesterdayCard}
        {tomorrow}
      </View>
    );
  }

  const cards = carouselOrder(days).map((d) => ({
    key: d.kind,
    node: d.kind === 'yesterday' ? yesterdayCard : d.kind === 'today' ? today : tomorrow,
    // The locked card is dark: it scales but never fades, so its text keeps its contrast.
    fades: d.kind !== 'tomorrow',
  }));

  return (
    <Row
      // A new day or preview day starts again, centred on today.
      key={`${dateKey}-${previewDay ?? ''}`}
      cards={cards}
      todayIndex={cards.findIndex((c) => c.key === 'today')}
    />
  );
}

type RowProps = {
  cards: { key: string; node: ReactNode; fades: boolean }[];
  todayIndex: number;
};

function Row({ cards, todayIndex }: RowProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const cardWidth = Math.round(width * HOME.cardWidthShare);
  const interval = cardWidth + HOME.cardGap;
  const start = todayIndex * interval;

  const scroll = useRef<ScrollViewInstance>(null);
  const centred = useRef(false);
  const scrollX = useRef(new Animated.Value(start)).current;

  // contentOffset opens it on today; scrollTo covers platforms that ignore it.
  const centre = () => {
    if (centred.current) return;
    centred.current = true;
    scroll.current?.scrollTo({ x: start, animated: false });
  };

  const sideStyle = (index: number, fades: boolean) => {
    if (reduceMotion) return null;
    const inputRange = [(index - 1) * interval, index * interval, (index + 1) * interval];
    const at = (side: number) =>
      scrollX.interpolate({ inputRange, outputRange: [side, 1, side], extrapolate: 'clamp' });
    return {
      transform: [{ scale: at(HOME.sideCardScale) }],
      ...(fades ? { opacity: at(HOME.sideCardOpacity) } : null),
    };
  };

  return (
    <Animated.ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentOffset={{ x: start, y: 0 }}
      onContentSizeChange={centre}
      snapToInterval={reduceMotion ? undefined : interval}
      decelerationRate={reduceMotion ? 'normal' : 'fast'}
      disableIntervalMomentum
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
      })}
      contentContainerStyle={{
        paddingHorizontal: (width - cardWidth) / 2,
        gap: HOME.cardGap,
      }}
    >
      {cards.map((card, i) => (
        <Animated.View key={card.key} style={[{ width: cardWidth }, sideStyle(i, card.fades)]}>
          {card.node}
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  // Cards in the row are as tall as the tallest one.
  fill: {
    flexGrow: 1,
  },
  stack: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.md,
  },
});
