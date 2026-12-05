import { flameShaderSource, glsl, glslColor } from '@/components/flame.sksl';
import { COLORS, FLAME } from '@/constants/theme';

import {
  advanceHold,
  coreRadius,
  emberFlicker,
  emberScale,
  flameHint,
  flameMode,
  HOLD_START,
  LIGHT,
  LIGHT_MOTION,
  lightBounds,
  lightIntensity,
  lightParams,
  maxFlickerHz,
  pressHold,
  releaseHold,
  remainingHoldMs,
  type HoldState,
  type LightParams,
} from './flame';

/** Moves time on in 16 ms frames (the last one shorter), like the screen. */
function run(s: HoldState, ms: number): HoldState {
  let left = ms;
  while (left > 0) {
    const step = Math.min(16, left);
    s = advanceHold(s, step);
    left -= step;
  }
  return s;
}

describe('holding the button', () => {
  it('completes only after 3000 ms of holding', () => {
    expect(FLAME.holdMs).toBe(3000);
    const held = pressHold(HOLD_START);
    expect(run(held, 2999).complete).toBe(false);
    expect(run(held, 2999).progress).toBeLessThan(1);
    expect(run(held, 3000).complete).toBe(true);
    expect(run(held, 3000).progress).toBe(1);
    expect(remainingHoldMs(0)).toBe(3000);
  });

  it('never completes when released early, and the light recedes over 800 ms', () => {
    let s = run(pressHold(HOLD_START), 2900);
    s = releaseHold(s);
    expect(run(s, 400).progress).toBeGreaterThan(0);
    expect(run(s, 800).progress).toBe(0);
    s = run(s, 60_000);
    expect(s.complete).toBe(false);
    expect(s.progress).toBe(0);
  });

  it('needs the full remaining time again after a release', () => {
    let s = releaseHold(run(pressHold(HOLD_START), 1500));
    s = run(s, 200);
    const left = remainingHoldMs(s.progress);
    expect(left).toBeGreaterThan(1500);
    s = pressHold(s);
    expect(run(s, left - 20).complete).toBe(false);
    expect(run(s, left + 20).complete).toBe(true);
  });

  it('stays complete once full, whatever happens next', () => {
    const full = run(pressHold(HOLD_START), 3000);
    expect(run(releaseHold(full), 5000)).toEqual(full);
  });

  it('pulses light haptics every 400 ms while holding', () => {
    expect(FLAME.hapticEveryMs).toBe(400);
  });
});

/** Progress from 0 to 1 in 1% steps. */
const STEPS = Array.from({ length: 101 }, (_, i) => i / 100);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

describe('flash safety', () => {
  it('keeps everything that moves at or under 2 Hz', () => {
    expect(FLAME.flickerMaxHz).toBe(2);
    expect(maxFlickerHz()).toBeLessThanOrEqual(FLAME.flickerMaxHz);
  });

  it('counts the rays, their soft shape, the shimmer, the breathing and the flicker', () => {
    const base = { ...LIGHT_MOTION, rays: [{ count: 9, revPerSec: 0.05, weight: 1 }] };
    expect(maxFlickerHz(base)).toBeLessThanOrEqual(2);
    // 12 rays turning at 0.1 of a turn a second, shaped to the power 2: 2.4 Hz.
    expect(maxFlickerHz({ ...base, rays: [{ count: 12, revPerSec: 0.1, weight: 1 }] })).toBeGreaterThan(2);
    expect(maxFlickerHz({ ...base, shimmer: { ...base.shimmer, velocity: { x: 0, y: 2.5 } } })).toBeGreaterThan(2);
    expect(maxFlickerHz({ ...base, breathing: { hz: 2.4, amount: 0.05 } })).toBeGreaterThan(2);
    expect(maxFlickerHz({ ...base, ember: [{ hz: 3, amount: 0.02 }] })).toBeGreaterThan(2);
  });

  it('puts exactly those speeds into the shader, and time moves nothing else', () => {
    const src = flameShaderSource();
    for (const r of LIGHT_MOTION.rays) {
      expect(src).toContain(`cos(${glsl(r.count)} * (ang - ${glsl(6.2831853 * r.revPerSec)} * time))`);
    }
    expect(src).toContain(`, ${glsl(LIGHT_MOTION.raySharpness)});`);
    const v = LIGHT_MOTION.shimmer.velocity;
    expect(src).toContain(`float2(${glsl(v.x)}, ${glsl(v.y)}) * time`);
    expect(src).toContain(`${glsl(LIGHT_MOTION.breathing.hz)} * time`);
    // The uniform, each ray layer, the shimmer and the breathing.
    expect(src.match(/\btime\b/g)).toHaveLength(1 + LIGHT_MOTION.rays.length + 2);
  });

  it('turns whole numbers of rays, so there is no seam where the angle wraps', () => {
    for (const r of LIGHT_MOTION.rays) expect(Number.isInteger(r.count)).toBe(true);
  });

  it('only gets brighter as the hold goes on', () => {
    const keys: (keyof LightParams)[] = ['haloRadius', 'haloStrength', 'rayStrength', 'rayReach', 'fill', 'extent'];
    let last = lightParams(0);
    for (const p of STEPS) {
      const now = lightParams(p);
      for (const k of keys) expect(now[k]).toBeGreaterThanOrEqual(last[k] - 1e-12);
      expect(lightIntensity(p)).toBeGreaterThanOrEqual(lightIntensity(Math.max(0, p - 0.01)));
      expect(emberScale(p)).toBeGreaterThanOrEqual(emberScale(Math.max(0, p - 0.01)));
      last = now;
    }
  });

  it('starts from nothing and ends with the whole screen lit, with no jumps', () => {
    const rest = lightParams(0);
    expect(rest.haloStrength).toBe(0);
    expect(rest.rayStrength).toBe(0);
    expect(rest.fill).toBe(0);
    expect(rest.extent).toBe(0);
    expect(lightParams(1).fill).toBe(1);
    expect(lightParams(LIGHT.fillFrom).fill).toBe(0);
    // No 1% step changes any strength by more than a small amount.
    for (const p of STEPS.slice(1)) {
      const a = lightParams(p - 0.01);
      const b = lightParams(p);
      expect(b.haloStrength - a.haloStrength).toBeLessThan(0.07);
      expect(b.rayStrength - a.rayStrength).toBeLessThan(0.03);
      expect(b.fill - a.fill).toBeLessThan(0.04);
    }
  });

  it('keeps the flame still at rest and its flicker gentle', () => {
    const most = LIGHT_MOTION.ember.reduce((sum, e) => sum + e.amount, 0);
    for (let t = 0; t < 5; t += 0.05) {
      expect(emberFlicker(0, t)).toBe(0);
      expect(Math.abs(emberFlicker(1, t))).toBeLessThanOrEqual(most + 1e-12);
    }
    expect(most).toBeLessThanOrEqual(0.06);
    expect(emberScale(0)).toBe(1);
    expect(emberScale(1)).toBeCloseTo(1 + LIGHT.emberGrow);
  });

  it('uses soft gold and peach: warm, never hot pink or white', () => {
    for (const c of [FLAME.gold, FLAME.peach]) {
      const [r, g, b] = hex(c);
      expect(r).toBe(255);
      expect(g).toBeGreaterThan(b); // warm, not pink
      expect(Math.min(g, b)).toBeLessThan(200); // a colour, not white glare
    }
    const src = flameShaderSource();
    expect(src).toContain(glslColor(FLAME.gold));
    expect(src).toContain(glslColor(FLAME.peach));
    for (const pink of [COLORS.accent, COLORS.rose, COLORS.accentPressed]) expect(src).not.toContain(glslColor(pink));
  });
});

describe('the light starts at the flame', () => {
  const W = 390;
  const H = 844;
  const OX = 195;
  const OY = 300;

  it('draws nothing at rest, a box around the flame early on, and the whole screen once filling', () => {
    expect(lightBounds(0, OX, OY, W, H)).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    const early = lightBounds(0.05, OX, OY, W, H);
    expect(early.x).toBeLessThan(OX);
    expect(early.x + early.width).toBeGreaterThan(OX);
    expect(early.y).toBeLessThan(OY);
    expect(early.y + early.height).toBeGreaterThan(OY);
    expect(early.width * early.height).toBeLessThan(W * H * 0.5);
    expect(lightBounds(LIGHT.fillFrom + 0.01, OX, OY, W, H)).toEqual({ x: 0, y: 0, width: W, height: H });
    expect(lightBounds(1, OX, OY, W, H)).toEqual({ x: 0, y: 0, width: W, height: H });
  });

  it('never cuts the light off as it grows', () => {
    let last = lightBounds(0.01, OX, OY, W, H);
    for (const p of STEPS.slice(2)) {
      const b = lightBounds(p, OX, OY, W, H);
      expect(b.x).toBeLessThanOrEqual(last.x);
      expect(b.y).toBeLessThanOrEqual(last.y);
      expect(b.x + b.width).toBeGreaterThanOrEqual(last.x + last.width);
      expect(b.y + b.height).toBeGreaterThanOrEqual(last.y + last.height);
      last = b;
    }
  });

  it('keeps the light thin over the flame image, which grows with it', () => {
    expect(coreRadius(0, 140, 390)).toBeCloseTo((LIGHT.coreShare * 140) / 390);
    expect(coreRadius(1, 140, 390)).toBeGreaterThan(coreRadius(0, 140, 390));
    expect(coreRadius(0.5, 140, 0)).toBe(0);
  });
});

describe('the tap version', () => {
  it('is used with Reduce Motion, a screen reader, or on web', () => {
    expect(flameMode({ reduceMotion: false, screenReader: false, web: false })).toBe('hold');
    expect(flameMode({ reduceMotion: true, screenReader: false, web: false })).toBe('tap');
    expect(flameMode({ reduceMotion: false, screenReader: true, web: false })).toBe('tap');
    expect(flameMode({ reduceMotion: false, screenReader: false, web: true })).toBe('tap');
  });

  it('says what to do', () => {
    expect(flameHint('hold', false).text).toBe('Press and hold');
    expect(flameHint('tap', false).text).toBe('Tap to continue');
    expect(flameHint('tap', true).accessibilityHint).toBe('Double-tap to continue');
  });
});
