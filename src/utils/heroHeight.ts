import { GLOW } from '@/constants/theme';

/** A glow hero's height for a window height: GLOW.heroShare of it, within GLOW.heroMin and GLOW.heroMax. */
export function heroHeight(windowHeight: number): number {
  return Math.min(GLOW.heroMax, Math.max(GLOW.heroMin, Math.round(windowHeight * GLOW.heroShare)));
}
