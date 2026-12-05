import { useMemo } from 'react';
import { PixelRatio, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Canvas, Rect, Shader, Skia } from '@shopify/react-native-skia';
import {
  makeMutable,
  useDerivedValue,
  useFrameCallback,
  type SharedValue,
} from 'react-native-reanimated';

import { DECORATIVE } from '@/components/decorative';
import { flameShaderSource } from '@/components/flame.sksl';
import { FLAME, ONBOARDING } from '@/constants/theme';
import { coreRadius, lightBounds, lightParams } from '@/content/flame';

type Props = {
  /** 0 to 1; 1 fills the screen. */
  progress: SharedValue<number>;
  /** The flame image's centre in window points: the light spreads from here. */
  originX: SharedValue<number>;
  originY: SharedValue<number>;
};

// Compiled once. Null only if the shader fails to compile; the light then
// doesn't draw, and the step still completes.
const EFFECT = Skia.RuntimeEffect.Make(flameShaderSource());

// One clock for the light and the flame image's flicker, so the light that
// FlameReveal shows over Home carries on from the onboarding screen without a
// jump. Frame timestamps (ms) are shared across frame callbacks; `epoch` makes
// the shader's time start near 0, where its float maths is most precise.
const epoch = makeMutable(-1);
const clock = makeMutable(0);

/** Seconds since the light's clock started (moves only while a FlameTakeover is on screen). */
export const flameClock: SharedValue<number> = clock;

/** Starts the shared clock again from 0 (when a new onboarding begins). */
export function resetFlameClock() {
  epoch.value = -1;
}

/**
 * The Light your flame candle light, a Skia shader over the whole window.
 * Decorative and never takes touches. To stay light on low-end Android it
 * draws at FLAME.pixelsPerPoint (scaled up; the softness hides it) and only
 * on the box the light has reached (lightBounds). Native only:
 * FlameTakeover.web.tsx draws nothing.
 */
export function FlameTakeover({ progress, originX, originY }: Props) {
  const { width, height } = useWindowDimensions();
  // Canvas points to window points. A canvas of k × the window, drawn at the
  // screen's pixel ratio, has FLAME.pixelsPerPoint pixels per window point.
  const k = Math.min(1, FLAME.pixelsPerPoint / PixelRatio.get());
  const cw = Math.ceil(width * k);
  const ch = Math.ceil(height * k);

  useFrameCallback(({ timestamp }) => {
    if (epoch.value < 0) epoch.value = timestamp;
    clock.value = (timestamp - epoch.value) / 1000;
  });

  const uniforms = useDerivedValue(() => {
    const l = lightParams(progress.value);
    return {
      size: [cw, ch],
      origin: [originX.value * k, originY.value * k],
      haloRadius: l.haloRadius,
      haloStrength: l.haloStrength,
      rayStrength: l.rayStrength,
      rayReach: l.rayReach,
      fill: l.fill,
      extent: l.extent,
      core: coreRadius(progress.value, ONBOARDING.emberSize, width),
      time: clock.value,
    };
  });
  const bounds = useDerivedValue(() => lightBounds(progress.value, originX.value * k, originY.value * k, cw, ch));
  const x = useDerivedValue(() => bounds.value.x);
  const y = useDerivedValue(() => bounds.value.y);
  const rectWidth = useDerivedValue(() => bounds.value.width);
  const rectHeight = useDerivedValue(() => bounds.value.height);

  const box = useMemo(
    () => ({ width: cw, height: ch, transform: [{ scale: 1 / k }], transformOrigin: 'top left' as const }),
    [cw, ch, k]
  );

  if (!EFFECT) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" {...DECORATIVE}>
      <Canvas style={box} pointerEvents="none">
        <Rect x={x} y={y} width={rectWidth} height={rectHeight}>
          <Shader source={EFFECT} uniforms={uniforms} />
        </Rect>
      </Canvas>
    </View>
  );
}
