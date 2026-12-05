import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { BLOCK, COLORS } from '@/constants/theme';
import { pageDotsLabel } from '@/utils/labels';
import { dotShapes, dotsRowWidth, type DotSizes } from '@/utils/pageDots';

type Props = {
  count: number;
  /** The current page, from 0. */
  index: number;
  /** The page the pill glides from (the last slide's). Without it, the pill is simply on `index`. */
  fromIndex?: number;
  /** When the glide starts and how long it takes. */
  glideDelayMs?: number;
  glideMs?: number;
};

const SIZES: DotSizes = { dot: BLOCK.dot, active: BLOCK.dotActiveWidth, gap: BLOCK.dotGap };

/**
 * Page dots: the current page is an elongated accent pill, the others grey
 * dots (3:1 on the base). Not tappable; screen readers hear "Page 2 of 3".
 * Given `fromIndex`, the pill glides there from the previous page (transforms
 * and opacity only); the onboarding screen leaves it out with Reduce Motion.
 */
export function PageDots({ count, index, fromIndex, glideDelayMs = 0, glideMs = 0 }: Props) {
  const pos = useSharedValue(fromIndex ?? index);

  useEffect(() => {
    if (pos.value === index) return;
    pos.value = withDelay(
      glideDelayMs,
      withTiming(index, { duration: glideMs, easing: Easing.inOut(Easing.cubic) })
    );
    return () => cancelAnimation(pos);
  }, [index, glideDelayMs, glideMs, pos]);

  return (
    <View
      style={[styles.row, { width: dotsRowWidth(count, SIZES) }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={pageDotsLabel(index, count)}
    >
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} i={i} count={count} pos={pos} />
      ))}
    </View>
  );
}

/**
 * One dot, or the pill: two round caps and a straight middle between them
 * (so nothing is squashed when it stretches), in grey with the accent over it.
 */
function Dot({ i, count, pos }: { i: number; count: number; pos: SharedValue<number> }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: dotShapes(pos.value, count, SIZES)[i].x }] }));
  const middle = useAnimatedStyle(() => {
    const m = dotShapes(pos.value, count, SIZES)[i].width - SIZES.dot;
    // A 1pt-wide bar scaled about its centre, moved to start at the left cap's centre.
    return { transform: [{ translateX: SIZES.dot / 2 + m / 2 - 0.5 }, { scaleX: m }] };
  });
  const rightCap = useAnimatedStyle(() => ({
    transform: [{ translateX: dotShapes(pos.value, count, SIZES)[i].width - SIZES.dot }],
  }));
  const accent = useAnimatedStyle(() => ({ opacity: dotShapes(pos.value, count, SIZES)[i].active }));

  const shape = (color: string) => (
    <>
      <View style={[styles.cap, { backgroundColor: color }]} />
      <Animated.View style={[styles.bar, { backgroundColor: color }, middle]} />
      <Animated.View style={[styles.cap, { backgroundColor: color }, rightCap]} />
    </>
  );

  return (
    <Animated.View style={[styles.dot, place]}>
      {shape(COLORS.dotInactive)}
      <Animated.View style={[StyleSheet.absoluteFill, accent]}>{shape(COLORS.accent)}</Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: BLOCK.dot,
  },
  dot: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BLOCK.dotActiveWidth,
    height: BLOCK.dot,
  },
  cap: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BLOCK.dot,
    height: BLOCK.dot,
    borderRadius: BLOCK.dot / 2,
  },
  bar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 1,
    height: BLOCK.dot,
  },
});
