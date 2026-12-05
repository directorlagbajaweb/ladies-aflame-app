import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { ImageSlot } from '@/components/ImageSlot';
import {
  BLOCK,
  BOX_SHADOW,
  COLORS,
  DISABLED_OPACITY,
  RADIUS,
  TYPE_ROLES,
} from '@/constants/theme';
import type { ImageSlotName } from '@/content/imageSlots';
import { infoCardLabel } from '@/utils/labels';

type Props = {
  /** Small uppercase caption: "Bible". */
  caption: string;
  title: string;
  /** A muted line under the title. */
  line?: string;
  image?: ImageSlotName;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
  /** Development gallery only: shows the pressed look. */
  showPressed?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A card on the dark base: an optional image, a small uppercase caption, a
 * title and a muted line. The whole card is one button, read as
 * "caption, title, line". It grows with large text; side by side cards are
 * laid out (and stacked) by the screen.
 */
export function InfoCard({
  caption,
  title,
  line,
  image,
  onPress,
  disabled,
  accessibilityHint,
  showPressed,
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={infoCardLabel(caption, title, line)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        (pressed || showPressed) && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {image && <ImageSlot slot={image} style={styles.image} />}
      <Text style={styles.caption}>{caption}</Text>
      <Text style={styles.title}>{title}</Text>
      {line ? <Text style={styles.line}>{line}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: BLOCK.infoCardPadding,
    gap: BLOCK.infoCardGap,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    boxShadow: BOX_SHADOW.card,
  },
  pressed: {
    backgroundColor: COLORS.raised,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  image: {
    width: '100%',
    aspectRatio: BLOCK.infoImageAspect,
    marginBottom: BLOCK.infoImageGap - BLOCK.infoCardGap,
    borderRadius: RADIUS.image,
  },
  caption: {
    ...TYPE_ROLES.overline,
    color: COLORS.blush,
  },
  title: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
  },
  line: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
});
