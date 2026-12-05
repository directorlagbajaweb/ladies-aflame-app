import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DECORATIVE } from '@/components/decorative';
import { LogoMark } from '@/components/LogoMark';
import { BLOCK, COLORS, FACE, LARGE_TEXT, MIN_LINE_HEIGHT_RATIO } from '@/constants/theme';
import { initialFor } from '@/content/profile';

type Props = {
  /** The person's name; without one (no accounts yet) the logo mark shows. */
  name?: string | null;
  size?: number;
};

/**
 * A circle with the person's initial, or the ministry's logo mark when there
 * is no name. Decorative: the greeting beside it carries the name. The letter
 * grows with large text up to LARGE_TEXT.tabLabelMaxScale, and the circle
 * grows with it, so the letter is never clipped.
 */
export function Avatar({ name, size = BLOCK.avatar }: Props) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), LARGE_TEXT.tabLabelMaxScale);
  const diameter = Math.round(size * scale);
  const initial = initialFor(name);
  const fontSize = Math.round(size * BLOCK.avatarInitialShare);

  return (
    <View
      style={[styles.circle, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}
      {...DECORATIVE}
    >
      {initial ? (
        <Text
          style={[
            styles.initial,
            { fontSize, lineHeight: Math.ceil(fontSize * MIN_LINE_HEIGHT_RATIO) },
          ]}
          maxFontSizeMultiplier={LARGE_TEXT.tabLabelMaxScale}
        >
          {initial}
        </Text>
      ) : (
        <LogoMark height={Math.round(diameter * BLOCK.avatarLogoShare)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.raised,
  },
  initial: {
    ...FACE.heading,
    color: COLORS.text,
    textAlign: 'center',
  },
});
