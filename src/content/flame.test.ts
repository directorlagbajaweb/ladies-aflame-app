import { flameShaderSource, glsl } from '@/components/flame.sksl';
import { FLAME } from '@/constants/theme';

import {
  advanceHold,
  FLAME_NOISE,
  fireTop,
  flameHint,
  flameIntensity,
  flameMode,
  HOLD_START,
  maxFlickerHz,
  pressHold,
  releaseHold,
  remainingHoldMs,
  type HoldState,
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

  it('never completes when released early, and the fire dies back over 800 ms', () => {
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

describe('flash safety', () => {
  it('keeps every moving part of the fire at or under 2 Hz', () => {
    expect(FLAME.flickerMaxHz).toBe(2);
    expect(maxFlickerHz()).toBeLessThanOrEqual(FLAME.flickerMaxHz);
  });

  it('would catch a layer that moves too fast', () => {
    const fast = { ...FLAME_NOISE, layers: [{ scale: 3, weight: 1, velocity: { x: 0, y: 2.5 } }] };
    expect(maxFlickerHz(fast)).toBeGreaterThan(FLAME.flickerMaxHz);
  });

  it('puts exactly those speeds into the shader', () => {
    const src = flameShaderSource();
    for (const l of FLAME_NOISE.layers) {
      expect(src).toContain(`float2(${glsl(l.velocity.x)}, ${glsl(l.velocity.y)}) * time`);
    }
    expect(src).toContain(`6.2831853 * ${glsl(FLAME_NOISE.flicker.hz)} * time`);
    // Time moves the noise and the flicker only: no other use of it.
    expect(src.match(/\btime\b/g)).toHaveLength(FLAME_NOISE.layers.length + 1 /* nl */ + 1 /* flicker */ + 1 /* uniform */);
  });

  it('only gets brighter as the hold goes on', () => {
    let last = -1;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const v = flameIntensity(p);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    expect(flameIntensity(0)).toBe(0);
    expect(flameIntensity(1)).toBe(1);
  });

  it('uses pink, peach and gold, never saturated red', () => {
    for (const hex of FLAME.colors) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      // Saturated red: red high, green and blue both low.
      expect(r > 200 && g < 80 && b < 80).toBe(false);
    }
  });
});

describe('drawing only what is needed', () => {
  it('draws nothing at 0, only above the button early on, and the whole screen once full', () => {
    expect(fireTop(0, 600, 390, 844)).toBe(844);
    const early = fireTop(0.1, 600, 390, 844);
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(600);
    expect(fireTop(1, 600, 390, 844)).toBe(0);
  });

  it('never cuts the flames off as they rise', () => {
    let last = Infinity;
    for (let p = 0.01; p <= 1; p += 0.01) {
      const top = fireTop(p, 600, 390, 844);
      expect(top).toBeLessThanOrEqual(last);
      last = top;
    }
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
