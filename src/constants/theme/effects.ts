import { COLORS } from './colors';

// The glow at the top of key screens, its curved edge, and the Light your
// flame fire. Glow colours never sit behind text (theme.test.ts checks).

export type GradientStop = { offset: number; color: string; opacity: number };

export const GLOW = {
  // The hero's base, from the screen's dark base into deep berry at the
  // curved edge. Flipped when the curve is on top.
  base: [
    { offset: 0, color: COLORS.background, opacity: 1 },
    { offset: 0.3, color: COLORS.glowTop, opacity: 1 },
    { offset: 1, color: COLORS.glowDeep, opacity: 1 },
  ] satisfies GradientStop[],
  // The warm spot behind the hero's image, fading out to nothing.
  warm: [
    { offset: 0, color: COLORS.peach, opacity: 0.9 },
    { offset: 0.35, color: COLORS.blush, opacity: 0.6 },
    { offset: 0.7, color: COLORS.rose, opacity: 0.25 },
    { offset: 1, color: COLORS.rose, opacity: 0 },
  ] satisfies GradientStop[],
  // Where the warm spot sits and how far it reaches, as shares of the hero.
  warmCenterY: 0.58,
  warmRadiusX: 0.7,
  warmRadiusY: 0.5,
  // Hero height: this share of the window height, within these limits.
  heroShare: 0.42,
  heroMin: 280,
  heroMax: 440,
};

// The curved (convex) edge where a glow or an image flows into the dark base.
export const CURVE = {
  // How far the curve dips, as a share of the width.
  depthShare: 0.14,
};

// ImageSlot's stand-ins until the real images arrive: a berry gradient for
// photos, a soft blush glow for illustrations.
export const PLACEHOLDER = {
  photoFrom: COLORS.raised,
  photoTo: COLORS.glowDeep,
  illustration: COLORS.blush,
  illustrationOpacity: 0.45,
};

// Light your flame (Step 22f; the candle light from Step 24b). How the light
// grows and moves is in src/content/flame.ts.
export const FLAME = {
  holdMs: 3000,
  dieBackMs: 800,
  revealFadeMs: 600,
  // Local flicker stays under this, well below 3 flashes a second.
  flickerMaxHz: 2,
  hapticEveryMs: 400,
  // The light draws at this many pixels per point and is scaled up: its
  // softness hides it, and it keeps low-end Android smooth.
  pixelsPerPoint: 1,
  // The candle light: soft gold near the flame, peach towards the edges.
  // Never hot pink, never white (flame.test.ts checks).
  gold: '#FFE3A3',
  peach: COLORS.peach,
};
