import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';

import { COLORS, RADIUS, STORIES } from '@/constants/theme';
import type { ArtSource } from '@/services/storyArt';

type Props = {
  /** From storyArt() or teaserArt(); null without Supabase settings. */
  art: ArtSource | null;
  /** Read by screen readers; leave out when the card around it has a label. */
  alt?: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A story picture (cover or passage), 4:3 with rounded corners. A soft blush
 * tile shows until it loads, or if it can't (offline and never saved).
 */
export function StoryArt({ art, alt, opacity = 1, style }: Props) {
  const label = alt
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: alt }
    : { accessible: false, importantForAccessibility: 'no-hide-descendants' as const };
  return (
    <View style={[styles.box, style]} {...label}>
      {art && (
        <Image
          source={art.source}
          cachePolicy={art.cachePolicy}
          contentFit="cover"
          transition={200}
          style={[StyleSheet.absoluteFill, { opacity }]}
          accessible={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    aspectRatio: STORIES.artAspect,
    borderRadius: RADIUS.image,
    overflow: 'hidden',
    backgroundColor: COLORS.blushTile,
  },
});
