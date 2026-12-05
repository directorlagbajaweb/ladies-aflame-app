import { useEffect, useRef, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { REDUCED_FADE_MS, revealTimings, type RevealMode, type RevealTiming } from '@/content/onboarding';

const EASE_OUT = Easing.out(Easing.cubic);
// Reanimated skips animations when the system's Reduce Motion is on. A fade
// is fine with Reduce Motion (the design asks for a quick one), so it always
// runs; the rise is turned off by the mode instead.
const FADE = ReduceMotion.Never;

type Props = {
  /** The full design's timing; `mode` turns it into a quick fade or nothing. */
  timing: RevealTiming;
  mode: RevealMode;
  /** Wait until this is true before starting (a story card coming into view). Defaults to true. */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Fades its children in and lets them rise (or settle from a slight zoom) into place when it first appears
 * (ease-out, nothing bouncy). With Reduce Motion it only fades, quickly; with a
 * screen reader it is there at once. Opacity and transform only, on the UI
 * thread. Never blocks touches, and hides nothing from screen readers.
 */
export function Reveal({ timing, mode, active = true, style, children }: Props) {
  const p = useSharedValue(mode === 'none' ? 1 : 0);
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) {
      if (!active && mode !== 'none') return;
      // Once, when it appears (or becomes active).
      started.current = true;
      const t = revealTimings({ part: timing }, mode).part;
      if (mode !== 'none') {
        p.value = withDelay(t.delayMs, withTiming(1, { duration: t.durationMs, easing: EASE_OUT, reduceMotion: FADE }));
      }
      return;
    }
    // The setting changed mid-reveal (the system settings are read a moment
    // after the screen appears): finish now, quickly or at once.
    if (p.value >= 1) return;
    cancelAnimation(p);
    if (mode === 'none') p.value = 1;
    else p.value = withTiming(1, { duration: REDUCED_FADE_MS, easing: EASE_OUT, reduceMotion: FADE });
  }, [mode, timing, active, p]);

  // Gone: stop.
  useEffect(() => () => cancelAnimation(p), [p]);

  const rise = mode === 'full' ? timing.rise : 0;
  const zoom = mode === 'full' ? timing.zoomFrom : 1;
  const animated = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * rise }, { scale: zoom + (1 - zoom) * p.value }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
