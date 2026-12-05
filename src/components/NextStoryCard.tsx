import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { StoryArt } from '@/components/StoryArt';
import { COLORS, RADIUS, SPACE, STORIES, TYPE_ROLES } from '@/constants/theme';
import type { StoryTeaser } from '@/content/stories/types';
import { teaserA11yLabel } from '@/content/stories/visibility';
import { teaserArt } from '@/services/storyArt';

/**
 * The next story, locked: its cover (dimmed, with a lock), title and
 * countdown. It takes only the teaser, which never holds the story's text,
 * so it can't show any. Not a button: screen readers hear one sentence.
 */
export function NextStoryCard({ teaser, label }: { teaser: StoryTeaser; label: string }) {
  return (
    <View style={styles.card} accessible accessibilityLabel={teaserA11yLabel(teaser.title, label)}>
      <View>
        <StoryArt art={teaserArt(teaser.slug)} opacity={STORIES.lockedCoverOpacity} style={styles.cover} />
        <View style={styles.badgeWrap} pointerEvents="none">
          <View style={styles.badge}>
            <Icon name="lock" size={STORIES.lockIconSize} color={COLORS.text} />
          </View>
        </View>
      </View>
      <View style={styles.text}>
        <Text style={styles.overline}>Next story</Text>
        <Text style={styles.title}>{teaser.title}</Text>
        <Text style={styles.countdown}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.verseCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  cover: {
    borderRadius: 0,
  },
  badgeWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: STORIES.lockBadge,
    height: STORIES.lockBadge,
    borderRadius: STORIES.lockBadge / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  text: {
    padding: STORIES.cardPadding,
    gap: SPACE.xs,
  },
  overline: {
    ...TYPE_ROLES.overline,
    color: COLORS.blush,
  },
  title: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
  },
  countdown: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
  },
});
