import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { DECORATIVE, DECORATIVE_SVG, svgId } from '@/components/decorative';
import { PLACEHOLDER } from '@/constants/theme';
import { IMAGE_SLOTS, type ImageSlotKind, type ImageSlotName } from '@/content/imageSlots';

type Props = {
  slot: ImageSlotName;
  /** Size, position and corners; the image fills this box. */
  style?: StyleProp<ViewStyle>;
};

/**
 * One of the redesign's named images (src/content/imageSlots.ts), or a
 * gradient placeholder until its file arrives. Always decorative: hidden from
 * screen readers, and it never takes touches.
 */
export function ImageSlot({ slot, style }: Props) {
  const { source, kind } = IMAGE_SLOTS[slot];
  return (
    <View style={[styles.box, style]} pointerEvents="none" {...DECORATIVE}>
      {source !== null ? (
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit={kind === 'photo' ? 'cover' : 'contain'}
          accessible={false}
        />
      ) : (
        <Placeholder kind={kind} />
      )}
    </View>
  );
}

function Placeholder({ kind }: { kind: ImageSlotKind }) {
  const id = svgId(useId(), 'placeholder');
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      {...DECORATIVE_SVG}
    >
      <Defs>
        {kind === 'photo' ? (
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={PLACEHOLDER.photoFrom} />
            <Stop offset="1" stopColor={PLACEHOLDER.photoTo} />
          </LinearGradient>
        ) : (
          <RadialGradient id={id} cx="50%" cy="55%" rx="42%" ry="42%">
            <Stop
              offset="0"
              stopColor={PLACEHOLDER.illustration}
              stopOpacity={PLACEHOLDER.illustrationOpacity}
            />
            <Stop offset="1" stopColor={PLACEHOLDER.illustration} stopOpacity={0} />
          </RadialGradient>
        )}
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
  },
});
