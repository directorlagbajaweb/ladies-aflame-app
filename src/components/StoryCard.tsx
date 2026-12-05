import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { StoryArt } from '@/components/StoryArt';
import { COLORS, RADIUS, STORIES, TYPE_ROLES, WHITE_CARD } from '@/constants/theme';
import { NO_COUNTS, totalsA11y, visibleTotals, type ReactionCounts, type ReactionKind } from '@/content/stories/reactions';
import type { StorySummary } from '@/content/stories/types';
import { storyCardA11yLabel } from '@/content/stories/visibility';
import { storyArt } from '@/services/storyArt';

type Props = {
  story: StorySummary;
  /** The card's date, "Monday 4 January". */
  date: string;
  /** Reaction counts (zero ones are hidden). */
  counts?: ReactionCounts;
  onPress: () => void;
};

/** A released story in the list: its cover, reference, title and date, on a white card. Opens the reader. */
const ICON: Record<ReactionKind, IconName> = { heart: 'heart', pray: 'prayingHands', flame: 'flame' };

export function StoryCard({ story, date, counts = NO_COUNTS, onPress }: Props) {
  const totals = visibleTotals(counts);
  const spoken = totalsA11y(counts);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={storyCardA11yLabel(story, date) + (spoken ? `, ${spoken}` : '')}
      accessibilityHint="Opens the story"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <StoryArt art={storyArt(story.slug, 'cover.jpg', story.version)} style={styles.cover} />
      <View style={styles.text}>
        <Text style={styles.reference}>{story.referenceLabel}</Text>
        <Text style={styles.title}>{story.title}</Text>
        <Text style={styles.date}>{date}</Text>
        {totals.length > 0 && (
          <View style={styles.totals}>
            {totals.map(({ kind, count }) => (
              <View key={kind} style={styles.total}>
                <Icon name={ICON[kind]} size={STORIES.totalsIconSize} color={COLORS.inkMuted} />
                <Text style={styles.totalText}>{count}</Text>
              </View>
            ))}
          </View>
        )}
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
  totals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: STORIES.totalsGap,
    marginTop: STORIES.cardTextGap,
  },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: STORIES.totalsIconGap,
  },
  totalText: {
    ...TYPE_ROLES.caption,
    color: COLORS.inkMuted,
  },
});
