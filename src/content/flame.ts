import { FLAME } from '@/constants/theme';

/*
 * Light your flame: the pure logic behind the hold-to-light button and the
 * fire (src/components/FlameTakeover.tsx). The screen animates with
 * Reanimated, using these numbers, so what the tests check here is what runs.
 *
 * Flash safety (Step 22a plan):
 * - The flames move upward: motion, not flashing.
 * - While holding, brightness only rises: every input to the fire grows with
 *   progress (flameIntensity, the reach, the width and the fill).
 * - Local flicker stays at or under FLAME.flickerMaxHz (2 Hz), below the
 *   3-flashes-a-second limit. maxFlickerHz() checks every moving part.
 * - Pink, peach and gold, never saturated red (FLAME.colors).
 */

// ---------- Which version of the step ----------

/** hold: press and hold to raise the fire. tap: one tap, a soft glow, a fade. */
export type FlameMode = 'hold' | 'tap';

/**
 * Reduce Motion, a screen reader (press-and-hold is awkward with VoiceOver and
 * TalkBack) or web (no Skia there) give the tap version.
 */
export function flameMode(opts: { reduceMotion: boolean; screenReader: boolean; web: boolean }): FlameMode {
  return opts.reduceMotion || opts.screenReader || opts.web ? 'tap' : 'hold';
}

export const FLAME_BUTTON_LABEL = 'Light your flame';

/** The muted line under the button, and what screen readers hear as its hint. */
export function flameHint(mode: FlameMode, screenReader: boolean) {
  return {
    text: mode === 'hold' ? 'Press and hold' : 'Tap to continue',
    accessibilityHint: screenReader
      ? 'Double-tap to continue'
      : mode === 'hold'
        ? 'Press and hold for 3 seconds'
        : 'Continues to the app',
  };
}

// ---------- Holding and releasing ----------

export type HoldState = {
  /** 0: no fire. 1: the fire fills the screen. */
  progress: number;
  holding: boolean;
  /** Progress when the finger lifted: the die-back takes FLAME.dieBackMs from there. */
  releasedFrom: number;
  complete: boolean;
};

export const HOLD_START: HoldState = { progress: 0, holding: false, releasedFrom: 0, complete: false };

// Float sums of many small steps can land a hair under 1.
const EPSILON = 1e-9;

export function pressHold(s: HoldState): HoldState {
  return s.complete ? s : { ...s, holding: true };
}

export function releaseHold(s: HoldState): HoldState {
  return s.complete || !s.holding ? s : { ...s, holding: false, releasedFrom: s.progress };
}

/**
 * Moves time on by `ms`. Holding fills linearly over FLAME.holdMs; released,
 * the fire dies back to 0 over FLAME.dieBackMs. Only holding to 1 completes,
 * and once complete nothing changes.
 */
export function advanceHold(s: HoldState, ms: number): HoldState {
  if (s.complete || ms <= 0) return s;
  if (s.holding) {
    const p = s.progress + ms / FLAME.holdMs;
    return p >= 1 - EPSILON ? { ...s, progress: 1, complete: true } : { ...s, progress: p };
  }
  if (s.progress <= 0) return s;
  const p = s.progress - (ms / FLAME.dieBackMs) * s.releasedFrom;
  return { ...s, progress: p <= EPSILON ? 0 : p };
}

/** How long a hold from this progress takes to fill the screen (the animation's duration). */
export function remainingHoldMs(progress: number): number {
  'worklet';
  return Math.max(0, Math.min(1, 1 - progress)) * FLAME.holdMs;
}

// ---------- What the fire draws ----------

/**
 * The fire's shape, in shares of the screen width. flame.sksl.ts writes these
 * into the shader, and fireTop() uses them to draw only up to the flames.
 */
export const FLAME_SHAPE = {
  // At full progress the tip reaches this far above the screen's top.
  reachBeyondTop: 0.35,
  // Half the width of the fire at the start and once it has spread.
  halfWidthStart: 0.2,
  halfWidthFull: 1.3,
  // The noise is stretched this much upward, so it makes tall tongues.
  stretch: 0.45,
  // Each tongue reaches between tipMax - tipVariation and tipMax times the
  // fire's reach, so nothing draws above tipMax × the reach.
  tipMax: 1.2,
  tipVariation: 0.6,
  // How far below the button the fire glows before it fills the screen.
  below: 0.3,
  // From this progress the whole screen fills with fire.
  fillFrom: 0.72,
};

/**
 * Noise layers, each drifting at `velocity` (noise cells a second; the noise
 * is sampled ahead by it, so positive y carries the flames up the screen).
 * A pixel's brightness changes about as often
 * as cells pass it, so each layer flickers at most |velocity| times a second.
 * Larger layers move faster on screen, so the fire still rises as one.
 */
export const FLAME_NOISE = {
  layers: [
    { scale: 3, weight: 0.5, velocity: { x: 0.25, y: 1.7 } },
    { scale: 6, weight: 0.25, velocity: { x: -0.3, y: 1.6 } },
    { scale: 12, weight: 0.15, velocity: { x: 0.2, y: 1.5 } },
    { scale: 24, weight: 0.1, velocity: { x: -0.15, y: 1.4 } },
  ],
  // A gentle brightness wave across the flames.
  flicker: { hz: 1.6, amount: 0.06 },
};

/** The fastest local change in the fire, in cycles a second. Must be at most FLAME.flickerMaxHz. */
export function maxFlickerHz(noise = FLAME_NOISE): number {
  const layerHz = noise.layers.map((l) => Math.hypot(l.velocity.x, l.velocity.y));
  return Math.max(noise.flicker.hz, ...layerHz);
}

/**
 * Overall strength of the fire for a progress: 0 at 0, 1 by full, and it
 * never falls while progress rises, so brightness only goes up while holding.
 */
export function flameIntensity(progress: number): number {
  'worklet';
  const t = Math.max(0, Math.min(1, progress / 0.15));
  return t * t * (3 - 2 * t);
}

/**
 * The y (in the same units as the arguments) above which the fire draws
 * nothing: the shader runs only from here down, which keeps it light on
 * low-end Android. The whole height once the fire fills the screen.
 */
export function fireTop(progress: number, originY: number, width: number, height: number): number {
  'worklet';
  if (progress <= 0) return height;
  if (progress >= FLAME_SHAPE.fillFrom) return 0;
  const originShare = originY / width;
  const reach = progress * (originShare + FLAME_SHAPE.reachBeyondTop);
  const top = originY - (reach * FLAME_SHAPE.tipMax + 0.05) * width;
  return Math.max(0, Math.min(height, top));
}
