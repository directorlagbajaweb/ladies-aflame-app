/*
 * Page dots geometry, so the active pill can glide between pages with
 * transforms only (no layout animation). `pos` is the page the pill is at,
 * fractional while it glides (1.5 = half way from page 2 to page 3).
 */

export type DotSizes = { dot: number; active: number; gap: number };

export type DotShape = {
  /** Left edge, from the row's left. */
  x: number;
  width: number;
  /** 0: a grey dot. 1: the accent pill. */
  active: number;
};

/** The row's width: one pill and the rest dots, whichever page is current. */
export function dotsRowWidth(count: number, s: DotSizes): number {
  'worklet';
  return count <= 0 ? 0 : (count - 1) * (s.dot + s.gap) + s.active;
}

/**
 * Where each dot is for a pill at `pos`. At a whole page this is the static
 * layout (the current dot is the wide pill, the others round dots, one gap
 * apart). In between, the pill's width passes smoothly from one dot to the
 * next and the dots after it slide over to make room.
 */
export function dotShapes(pos: number, count: number, s: DotSizes): DotShape[] {
  'worklet';
  const extra = s.active - s.dot;
  const out: DotShape[] = [];
  let before = 0; // how much of the pill's extra width is to the left of dot i
  for (let i = 0; i < count; i++) {
    const active = Math.max(0, 1 - Math.abs(pos - i));
    out.push({ x: i * (s.dot + s.gap) + extra * before, width: s.dot + extra * active, active });
    before += active;
  }
  return out;
}
