import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { LockedDayCard } from '@/components/LockedDayCard';
import { PillButton } from '@/components/PillButton';
import { PastCard, TodayCard } from '@/components/VerseCard';
import { BOX_SHADOW, COLORS, HOME, RADIUS, SPACE, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import { getDevotional } from '@/content/devotionals';
import {
  carouselDays,
  carouselOrder,
  type CarouselCard,
  type PastDay,
} from '@/content/devotionals/carousel';
import { fromDateKey } from '@/content/devotionals/today';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useToday } from '@/hooks/useToday';
import { formatDayMonth } from '@/utils/date';

type Props = {
  /** A vertical stack instead (large text, screen reader): today, tomorrow, then Earlier days. */
  stacked: boolean;
};

/**
 * Home's verse cards: every past day of the cycle, today and a locked
 * tomorrow, which days from carouselDays(). Side by side, it is a virtualised
 * list (only the cards near the screen exist) that opens centred on today,
 * snaps one card at a time, and the cards either side are a little smaller
 * and faded. A "Today" pill appears when another card is centred. With Reduce
 * Motion nothing scales or fades, it doesn't snap, and the pill jumps.
 */
export function VerseCarousel({ stacked }: Props) {
  const router = useRouter();
  const { dateKey, devotional } = useToday();
  const days = useMemo(() => carouselDays(dateKey), [dateKey]);

  // Counts the times today's card may have become shorter (Row measures again).
  const [shrinks, setShrinks] = useState(0);

  const today = (
    <TodayCard
      devotional={devotional}
      dateKey={dateKey}
      // Over Home, so Back returns here.
      onPress={() => router.push('/today')}
      onListen={() => router.push('/prayer')}
      onShrink={() => setShrinks((n) => n + 1)}
      style={styles.fill}
    />
  );

  if (stacked) {
    return (
      <View style={styles.stack}>
        {today}
        {days.tomorrow && <LockedDayCard />}
        {days.past.length > 0 && (
          <PillButton
            label="Earlier days"
            variant="secondary"
            onPress={() => router.push('/earlier-days')}
          />
        )}
      </View>
    );
  }

  return (
    <Row
      // A new day starts again, centred on today.
      key={dateKey}
      cards={carouselOrder(days)}
      today={today}
      todayDay={devotional.day}
      shrinks={shrinks}
    />
  );
}

type RowProps = {
  cards: CarouselCard[];
  today: ReactNode;
  /** Re-renders the cards when today's devotional changes. */
  todayDay: number;
  /** Changes when today's card may be shorter: the row's height is measured again. */
  shrinks: number;
};

const keyFor = (card: CarouselCard) => (card.kind === 'past' ? `day-${card.day}` : card.kind);

function Row({ cards, today, todayDay, shrinks }: RowProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const cardWidth = Math.round(width * HOME.cardWidthShare);
  const interval = cardWidth + HOME.cardGap;
  // Padding before the first card, so card i is centred at offset i * interval.
  const side = (width - cardWidth) / 2;
  const todayIndex = cards.findIndex((c) => c.kind === 'today');
  const start = todayIndex * interval;

  const list = useRef<FlatList<CarouselCard>>(null);
  const scrollX = useRef(new Animated.Value(start)).current;
  const centred = useRef(false);
  const visibleRef = useRef(todayIndex);
  const [visible, setVisible] = useState(todayIndex);
  // The row never gets shorter as cards come and go, so nothing below it moves.
  const [rowHeight, setRowHeight] = useState(0);
  useEffect(() => setRowHeight(0), [shrinks]);

  const showVisible = useCallback((index: number) => {
    if (index === visibleRef.current) return;
    visibleRef.current = index;
    setVisible(index);
  }, []);

  const goToToday = useCallback(
    (animated: boolean) => {
      list.current?.scrollToOffset({ offset: start, animated });
      showVisible(todayIndex);
    },
    [start, todayIndex, showVisible]
  );

  // Every time Home comes into view it is on today again.
  useFocusEffect(
    useCallback(() => {
      if (centred.current && visibleRef.current !== todayIndex) goToToday(false);
    }, [goToToday, todayIndex])
  );

  // contentOffset opens it on today with no jump; scrollToOffset covers
  // platforms that ignore it (web).
  const centre = () => {
    if (centred.current) return;
    centred.current = true;
    list.current?.scrollToOffset({ offset: start, animated: false });
  };

  const getItemLayout = useCallback(
    (_: ArrayLike<CarouselCard> | null | undefined, index: number) => ({
      length: interval,
      offset: side + index * interval,
      index,
    }),
    [interval, side]
  );

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
        listener: (e: NativeSyntheticEvent<NativeScrollEvent>) =>
          showVisible(Math.round(e.nativeEvent.contentOffset.x / interval)),
      }),
    [scrollX, interval, showVisible]
  );

  const sideStyle = (index: number, fades: boolean) => {
    if (reduceMotion) return null;
    const inputRange = [(index - 1) * interval, index * interval, (index + 1) * interval];
    const at = (outside: number) =>
      scrollX.interpolate({ inputRange, outputRange: [outside, 1, outside], extrapolate: 'clamp' });
    return {
      transform: [{ scale: at(HOME.sideCardScale) }],
      ...(fades ? { opacity: at(HOME.sideCardOpacity) } : null),
    };
  };

  const onCellLayout = (e: LayoutChangeEvent) => {
    const height = Math.ceil(e.nativeEvent.layout.height);
    setRowHeight((h) => (height > h ? height : h));
  };

  const renderCard = (card: CarouselCard): ReactNode => {
    if (card.kind === 'today') return today;
    if (card.kind === 'tomorrow') return <LockedDayCard style={styles.fill} />;
    return <Past day={card} onOpen={(day) => router.push({ pathname: '/today', params: { day: String(day) } })} />;
  };

  return (
    <View>
      {/* Always this tall, so the cards never move when the pill comes and goes. */}
      <View style={styles.pillRow}>
        {visible !== todayIndex && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Today"
            accessibilityHint="Goes back to today's verse."
            onPress={() => goToToday(!reduceMotion)}
            style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
          >
            <Text style={styles.pillText}>Today</Text>
          </Pressable>
        )}
      </View>
      <Animated.FlatList
        ref={list}
        horizontal
        data={cards}
        keyExtractor={keyFor}
        extraData={todayDay}
        getItemLayout={getItemLayout}
        initialScrollIndex={todayIndex}
        contentOffset={{ x: start, y: 0 }}
        onContentSizeChange={centre}
        // Only the cards near the screen exist.
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={5}
        showsHorizontalScrollIndicator={false}
        snapToInterval={reduceMotion ? undefined : interval}
        decelerationRate={reduceMotion ? 'normal' : 'fast'}
        disableIntervalMomentum
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentContainerStyle={{
          minHeight: rowHeight,
          paddingLeft: side,
          paddingRight: side - HOME.cardGap,
        }}
        renderItem={({ item, index }) => (
          <View style={[styles.cell, { width: interval }]} onLayout={onCellLayout}>
            {/* The locked card is dark: it scales but never fades, so its text keeps its contrast. */}
            <Animated.View
              style={[styles.fill, { width: cardWidth }, sideStyle(index, item.kind !== 'tomorrow')]}
            >
              {renderCard(item)}
            </Animated.View>
          </View>
        )}
      />
    </View>
  );
}

function Past({ day, onOpen }: { day: PastDay; onOpen: (day: number) => void }) {
  const devotional = getDevotional(day.day);
  if (!devotional) return null;
  return (
    <PastCard
      devotional={devotional}
      yesterday={day.yesterday}
      date={formatDayMonth(fromDateKey(day.dateKey).getTime())}
      onPress={() => onOpen(day.day)}
      style={styles.fill}
    />
  );
}

const styles = StyleSheet.create({
  // Cards in the row are as tall as the tallest one.
  fill: {
    flexGrow: 1,
  },
  // Each card plus the gap after it.
  cell: {
    flexGrow: 1,
    paddingRight: HOME.cardGap,
  },
  stack: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.md,
  },
  pillRow: {
    height: HOME.todayPillRow,
    paddingHorizontal: SPACE.screen,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  pill: {
    minHeight: TAP_TARGET,
    minWidth: TAP_TARGET,
    paddingHorizontal: HOME.todayPillPaddingX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
    boxShadow: BOX_SHADOW.accentGlow,
  },
  pillPressed: {
    backgroundColor: COLORS.accentPressed,
  },
  pillText: {
    ...TYPE_ROLES.label,
    color: COLORS.onAccent,
  },
});
