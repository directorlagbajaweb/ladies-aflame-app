import { FLAME } from '@/constants/theme';

/*
 * Light your flame: the pure logic behind the hold-to-light button and the
 * candle light (src/components/FlameTakeover.tsx). Holding makes the small
 * flame above the heading the light source: it flickers and grows a warm
 * halo, soft rays and a gentle shimmer spread from it, and the warm light
 * fills the screen. The screen feeds these functions into the shader, so what
 * the tests check here is what runs.
 *
 * Flash safety:
 * - While holding, brightness only rises: every strength, size and reach
 *   below grows with progress, and the shader only adds them up.
 * - Everything that moves (the flame's flicker, the slow turn of the rays,
 *   the shimmer, the light's breathing) stays at or under FLAME.flickerMaxHz
 *   (2 Hz), below the 3-flashes-a-second limit. maxFlickerHz() checks it.
 * - Soft gold and peach, never hot pink or white glare (FLAME.gold, .peach).
 */

// ---------- Which version of the step ----------

/** hold: press and hold to light the screen. tap: one tap, a soft glow, a fade. */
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
  /** 0: only the small flame. 1: the light fills the screen. */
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
 * the light recedes to 0 over FLAME.dieBackMs. Only holding to 1 completes,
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

// ---------- What the light draws ----------

const smoothstep = (a: number, b: number, x: number) => {
  'worklet';
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const mix = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};

/**
 * How the light grows over the hold. Sizes are in shares of the screen
 * width, measured from the flame.
 */
export const LIGHT = {
  // The warm halo: a soft round glow whose radius grows.
  haloRadiusStart: 0.16,
  haloRadiusFull: 0.7,
  // Its strength: most of it within the first 15% of the hold, the rest by 60%.
  haloEarly: 0.6,
  haloLate: 0.25,
  // The rays start at this progress and reach out further as the hold goes on.
  raysFrom: 0.12,
  rayStrength: 0.38,
  rayReachStart: 0.12,
  rayReachFull: 0.9,
  // From this progress the whole screen fills with the light.
  fillFrom: 0.6,
  // The light stays thin over the flame itself (this share of the flame
  // image's drawn size) until the screen fills, so the flame stays visible.
  coreShare: 0.12,
  // The flame image grows by this much by the end of the hold.
  emberGrow: 0.3,
};

/**
 * Everything that moves, with how often it can change a pixel's brightness.
 * - Rays: `count` soft rays turning at `revPerSec`. A pixel sees count ×
 *   revPerSec rays pass a second, and the rays' soft shape (cos to the power
 *   `sharpness`) adds overtones up to `sharpness` times that.
 * - Shimmer: noise drifting at `velocity` cells a second over the rays; a
 *   pixel changes about as often as cells pass it.
 * - Breathing: the halo's gentle swell. Ember: the flame image's flicker.
 */
export const LIGHT_MOTION = {
  rays: [
    { count: 9, revPerSec: 0.05, weight: 0.6 },
    { count: 13, revPerSec: -0.035, weight: 0.4 },
  ],
  raySharpness: 2,
  shimmer: { scale: 3, velocity: { x: 0.15, y: -0.35 }, amount: 0.6 },
  breathing: { hz: 1.2, amount: 0.05 },
  ember: [
    { hz: 1.3, amount: 0.035 },
    { hz: 1.9, amount: 0.02 },
  ],
};

/** The fastest local change in the light, in cycles a second. Must be at most FLAME.flickerMaxHz. */
export function maxFlickerHz(motion = LIGHT_MOTION): number {
  const rays = motion.rays.map((r) => r.count * Math.abs(r.revPerSec) * motion.raySharpness);
  const shimmer = Math.hypot(motion.shimmer.velocity.x, motion.shimmer.velocity.y);
  return Math.max(motion.breathing.hz, shimmer, ...rays, ...motion.ember.map((e) => e.hz));
}

/** 0 at rest, 1 within the first 15% of the hold; never falls as progress rises. */
export function lightIntensity(progress: number): number {
  'worklet';
  return smoothstep(0, 0.15, progress);
}

/** What the shader is given for a progress. Every value only grows with progress. */
export type LightParams = {
  haloRadius: number;
  haloStrength: number;
  rayStrength: number;
  rayReach: number;
  /** 0 to 1: how far the whole screen has filled with the light. */
  fill: number;
  /** Nothing draws further than this from the flame (0 at rest). */
  extent: number;
};

export function lightParams(progress: number): LightParams {
  'worklet';
  const p = Math.max(0, Math.min(1, progress));
  const L = LIGHT;
  const haloRadius = mix(L.haloRadiusStart, L.haloRadiusFull, smoothstep(0, 0.7, p));
  const haloStrength = L.haloEarly * lightIntensity(p) + L.haloLate * smoothstep(0.15, 0.6, p);
  const rayStrength = L.rayStrength * smoothstep(L.raysFrom, 0.6, p);
  const rayReach = mix(L.rayReachStart, L.rayReachFull, smoothstep(L.raysFrom, 0.85, p));
  const fill = smoothstep(L.fillFrom, 1, p);
  // Far enough that the halo and the rays have faded to nothing first.
  const extent = p <= 0 ? 0 : Math.max(2.6 * haloRadius, rayStrength > 0 ? 4 * rayReach : 0);
  return { haloRadius, haloStrength, rayStrength, rayReach, fill, extent };
}

/** The flame image's size for a progress: it grows as the light does. */
export function emberScale(progress: number): number {
  'worklet';
  return 1 + LIGHT.emberGrow * smoothstep(0, 1, progress);
}

/**
 * The flame image's flicker (a share of its height to stretch by) at `time`
 * seconds. Still at rest; gentle once the hold starts.
 */
export function emberFlicker(progress: number, time: number): number {
  'worklet';
  const on = smoothstep(0, 0.08, progress);
  if (on === 0) return 0;
  let f = 0;
  for (let i = 0; i < LIGHT_MOTION.ember.length; i++) {
    const e = LIGHT_MOTION.ember[i];
    f += e.amount * Math.sin(2 * Math.PI * e.hz * time + i * 1.7);
  }
  return on * f;
}

/** The light's radius over the flame itself, in shares of the width. */
export function coreRadius(progress: number, emberSize: number, width: number): number {
  'worklet';
  return width > 0 ? (LIGHT.coreShare * emberSize * emberScale(progress)) / width : 0;
}

/**
 * The part of the window the shader runs on ({x, y, width, height}, in the
 * same units as the arguments): nothing at rest, a box around the flame while
 * the light grows, and the whole window once it starts to fill. Keeps the
 * shader light on low-end Android.
 */
export function lightBounds(progress: number, originX: number, originY: number, width: number, height: number) {
  'worklet';
  const { fill, extent } = lightParams(progress);
  if (extent <= 0) return { x: 0, y: 0, width: 0, height: 0 };
  if (fill > 0) return { x: 0, y: 0, width, height };
  const r = extent * width;
  const x0 = Math.max(0, Math.floor(originX - r));
  const y0 = Math.max(0, Math.floor(originY - r));
  const x1 = Math.min(width, Math.ceil(originX + r));
  const y1 = Math.min(height, Math.ceil(originY + r));
  return { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0) };
}
