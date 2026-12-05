import { useId, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CurvedEdge } from '@/components/CurvedEdge';
import { DECORATIVE, DECORATIVE_SVG, svgId } from '@/components/decorative';
import { ImageSlot } from '@/components/ImageSlot';
import { GLOW } from '@/constants/theme';
import type { ImageSlotName } from '@/content/imageSlots';
import { curveDepth, type CurveEdge } from '@/utils/curve';
import { heroHeight } from '@/utils/heroHeight';

type Props = {
  /** Where the curve is: 'bottom' at the top of a screen, 'top' at the bottom. */
  edge?: CurveEdge;
  /** An image in the warm glow; its placeholder until the file arrives. */
  image?: ImageSlotName;
  /**
   * The warm blush and peach spot. Without it the glow is only dark berry,
   * so white text can sit anywhere on it (a title band).
   */
  warm?: boolean;
  /** Defaults to heroHeight() for the window. The hero grows if its children need more. */
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
  /**
   * Laid out over the glow, kept clear of the curve. With the warm spot, text
   * must sit on the dark part only; without it, white text can sit anywhere.
   */
  children?: ReactNode;
};

const pct = (share: number) => `${Math.round(share * 100)}%`;

/**
 * The glowing area at the top of key screens: dark base into deep berry, a
 * warm blush and peach spot behind the image, and a convex curved edge into
 * the dark base. Static (nothing moves), so Reduce Motion needs no change.
 */
export function GlowHero({
  edge = 'bottom',
  image,
  warm = true,
  minHeight,
  style,
  children,
}: Props) {
  const window = useWindowDimensions();
  const min = minHeight ?? heroHeight(window.height);
  const [size, setSize] = useState({ width: window.width, height: min });
  const reactId = useId();
  const baseId = svgId(reactId, 'glow-base');
  const warmId = svgId(reactId, 'glow-warm');
  const flip = edge === 'top';

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
  };

  const depth = curveDepth(size.width);

  return (
    <View
      style={[{ minHeight: min }, flip ? { paddingTop: depth } : { paddingBottom: depth }, style]}
      onLayout={onLayout}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none" {...DECORATIVE}>
        <Svg width={size.width} height={size.height} {...DECORATIVE_SVG}>
          <Defs>
            <LinearGradient id={baseId} x1="0" y1={flip ? '1' : '0'} x2="0" y2={flip ? '0' : '1'}>
              {GLOW.base.map((s) => (
                <Stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </LinearGradient>
            <RadialGradient
              id={warmId}
              cx="50%"
              cy={pct(flip ? 1 - GLOW.warmCenterY : GLOW.warmCenterY)}
              rx={pct(GLOW.warmRadiusX)}
              ry={pct(GLOW.warmRadiusY)}
            >
              {GLOW.warm.map((s) => (
                <Stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </RadialGradient>
          </Defs>
          <Rect width={size.width} height={size.height} fill={`url(#${baseId})`} />
          {warm && <Rect width={size.width} height={size.height} fill={`url(#${warmId})`} />}
        </Svg>
        {image && <ImageSlot slot={image} style={StyleSheet.absoluteFill} />}
        <CurvedEdge edge={edge} width={size.width} height={size.height} />
      </View>
      {children}
    </View>
  );
}
