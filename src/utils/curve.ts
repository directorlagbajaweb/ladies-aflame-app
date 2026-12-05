import { CURVE } from '@/constants/theme';

export type CurveEdge = 'top' | 'bottom';

/** How far the curve dips for a width, in whole pixels. */
export function curveDepth(width: number): number {
  return Math.round(width * CURVE.depthShare);
}

/**
 * SVG path for the two corner wedges outside a convex curved edge, on a
 * width × height area. Filled with the colour below (the dark base), they
 * leave the area with a curved edge. The curve meets the sides `depth` above
 * the edge and touches the edge in the middle.
 */
export function curveWedgesPath(edge: CurveEdge, width: number, height: number): string {
  const d = curveDepth(width);
  const mid = width / 2;
  return edge === 'bottom'
    ? `M0 ${height - d} Q${mid} ${height + d} ${width} ${height - d} L${width} ${height} L0 ${height} Z`
    : `M0 ${d} Q${mid} ${-d} ${width} ${d} L${width} 0 L0 0 Z`;
}
