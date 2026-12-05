import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StoryArt } from '@/components/StoryArt';
import { COLORS, RADIUS, STORIES, TYPE_ROLES, WHITE_CARD } from '@/constants/theme';
import type { StorySummary } from '@/content/stories/types';
import { storyCardA11yLabel } from '@/content/stories/visibility';
import { storyArt } from '@/services/storyArt';

type Props = {
  story: StorySummary;
  /** The card's date, "Monday 4 January". */
  date: string;
  onPress: () => void;
};

/** A released story in the list: its cover, reference, title and date, on a white card. Opens the reader. */
export function StoryCard({ story, date, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={storyCardA11yLabel(story, date)}
      accessibilityHint="Opens the story"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <StoryArt art={storyArt(story.slug, 'cover.jpg', story.version)} style={styles.cover} />
      <View style={styles.text}>
        <Text style={styles.reference}>{story.referenceLabel}</Text>
        <Text style={styles.title}>{story.title}</Text>
        <Text style={styles.date}>{date}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...WHITE_CARD,
    overflow: 'hidden',
  },
  pressed: {
    backgroundColor: COLORS.whitePressed,
  },
  cover: {
    borderRadius: 0,
    borderTopLeftRadius: RADIUS.verseCard,
    borderTopRightRadius: RADIUS.verseCard,
  },
  text: {
    padding: STORIES.cardPadding,
    gap: STORIES.cardTextGap,
  },
  reference: {
    ...TYPE_ROLES.overline,
    color: COLORS.accentOnLight,
  },
  title: {
    ...TYPE_ROLES.h3,
    color: COLORS.ink,
  },
  date: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.inkMuted,
  },
});
