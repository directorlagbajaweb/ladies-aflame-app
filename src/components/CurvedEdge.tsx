import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { DECORATIVE_SVG } from '@/components/decorative';
import { COLORS } from '@/constants/theme';
import { curveWedgesPath, type CurveEdge } from '@/utils/curve';

type Props = {
  edge: CurveEdge;
  /** The size of the area it sits over (it covers that area exactly). */
  width: number;
  height: number;
  /** The colour below the edge: the screen's dark base. */
  color?: string;
};

/**
 * The convex curved edge where a glow or an image meets the dark base. It
 * paints the two corners outside the curve in the base colour, so whatever is
 * under it (gradient, photo) ends in a curve. Decorative.
 */
export function CurvedEdge({ edge, width, height, color = COLORS.background }: Props) {
  if (width <= 0 || height <= 0) return null;
  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      {...DECORATIVE_SVG}
    >
      <Path d={curveWedgesPath(edge, width, height)} fill={color} />
    </Svg>
  );
}
