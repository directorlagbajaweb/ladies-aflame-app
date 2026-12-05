import { useEffect, useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { DECORATIVE, DECORATIVE_SVG, svgId } from '@/components/decorative';
import { FlameTakeover } from '@/components/FlameTakeover';
import { COLORS, FLAME, GLOW } from '@/constants/theme';
import type { FlameMode } from '@/content/flame';

export type FlameRevealRequest = {
  mode: FlameMode;
  /** Where it started, in window points: the flame image (hold) or the button (tap). */
  originX: number;
  originY: number;
};

type Props = FlameRevealRequest & {
  /** True once Home is underneath: the fade starts then. */
  ready: boolean;
  onDone: () => void;
};

/**
 * The end of Light your flame, over everything in the root layout. The
 * onboarding screen unmounts as soon as its route guard flips, so the candle
 * light (hold) or the soft glow (tap) is drawn again here, full, and fades away
 * over Home in FLAME.revealFadeMs. Decorative; never takes touches.
 */
export function FlameReveal({ mode, originX, originY, ready, onDone }: Props) {
  const opacity = useSharedValue(1);
  const full = useSharedValue(1);
  const x = useSharedValue(originX);
  const y = useSharedValue(originY);

  useEffect(() => {
    if (!ready) return;
    opacity.value = withTiming(0, { duration: FLAME.revealFadeMs }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    });
  }, [ready, opacity, onDone]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents="none" {...DECORATIVE}>
      {mode === 'hold' ? (
        <>
          {/* Under the light, in case its first frame comes a moment late. */}
          <View style={[StyleSheet.absoluteFill, styles.lightBase]} />
          <FlameTakeover progress={full} originX={x} originY={y} />
        </>
      ) : (
        <SoftGlow originX={originX} originY={originY} />
      )}
    </Animated.View>
  );
}

/** The tap version: the dark base with a warm glow where the button was. Static. */
function SoftGlow({ originX, originY }: { originX: number; originY: number }) {
  const { width, height } = useWindowDimensions();
  const id = svgId(useId(), 'soft-glow');
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} {...DECORATIVE_SVG}>
      <Defs>
        <RadialGradient
          id={id}
          cx={originX}
          cy={originY}
          rx={width * 0.9}
          ry={width * 0.9}
          gradientUnits="userSpaceOnUse"
        >
          {GLOW.warm.map((s) => (
            <Stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
          ))}
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill={COLORS.background} />
      <Rect width={width} height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  lightBase: {
    backgroundColor: FLAME.peach,
  },
});
