import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { TextLink } from '@/components/TextLink';
import { COLORS, RADIUS, SPACE, STORIES, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import {
  countOf,
  GUEST_PROMPT_MESSAGE,
  reactionA11yLabel,
  REACTION_KINDS,
  type ReactionKind,
} from '@/content/stories/reactions';
import type { Story } from '@/content/stories/types';
import { useOptionalAuth } from '@/context/AuthContext';
import { useReactions } from '@/hooks/useReactions';

const ICON: Record<ReactionKind, IconName> = { heart: 'heart', pray: 'prayingHands', flame: 'flame' };

/**
 * The final card's reactions: a heart, praying hands and a flame, each a pill
 * with its count. Given reactions are filled in the accent, the others
 * outlined. Signed in, a tap toggles it; a guest gets an invitation to make an
 * account; without accounts in this build, the counts only.
 */
export function ReactionBar({ story }: { story: Pick<Story, 'id' | 'slug'> }) {
  const { state, decision, promptOpen, closePrompt, message, popped, tap } = useReactions(story);
  const startAccount = useOptionalAuth()?.startAccount;

  useEffect(() => {
    if (promptOpen) AccessibilityInfo.announceForAccessibility(GUEST_PROMPT_MESSAGE);
  }, [promptOpen]);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {REACTION_KINDS.map((kind) => (
          <ReactionPill
            key={kind}
            kind={kind}
            count={countOf(state.counts, kind)}
            selected={state.mine[kind]}
            interactive={decision !== 'none'}
            popAt={popped?.kind === kind ? popped.at : 0}
            onPress={() => tap(kind)}
          />
        ))}
      </View>
      {message && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      {promptOpen && (
        <View style={styles.prompt}>
          <Text style={styles.promptText}>{GUEST_PROMPT_MESSAGE}</Text>
          <PillButton
            label="Create account"
            onPress={() => {
              closePrompt();
              // Clears "Maybe later": the guard opens Sign up (as Profile's card does).
              startAccount?.('signUp');
            }}
          />
          <TextLink label="Not now" onPress={closePrompt} style={styles.notNow} />
        </View>
      )}
    </View>
  );
}

function ReactionPill({
  kind,
  count,
  selected,
  interactive,
  popAt,
  onPress,
}: {
  kind: ReactionKind;
  count: number;
  selected: boolean;
  interactive: boolean;
  popAt: number;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!popAt) return;
    scale.value = withSequence(
      withTiming(STORIES.reactionPopScale, { duration: STORIES.reactionPopUpMs }),
      withTiming(1, { duration: STORIES.reactionPopDownMs })
    );
  }, [popAt, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const color = selected ? COLORS.onAccent : COLORS.ink;
  const label = reactionA11yLabel(kind, count, selected);
  const content = (
    <>
      <Animated.View style={pop}>
        <Icon name={ICON[kind]} size={STORIES.reactionIconSize} color={color} />
      </Animated.View>
      <Text style={[styles.count, { color }]}>{count}</Text>
    </>
  );

  if (!interactive) {
    return (
      <View style={[styles.pill, selected ? styles.on : styles.off]} accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        selected ? styles.on : styles.off,
        pressed && (selected ? styles.onPressed : styles.offPressed),
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: STORIES.reactionsTop,
    gap: SPACE.md,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: STORIES.reactionGap,
  },
  pill: {
    minHeight: TAP_TARGET,
    minWidth: TAP_TARGET,
    paddingHorizontal: STORIES.reactionPadX,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: STORIES.reactionIconGap,
    borderRadius: RADIUS.pill,
    borderWidth: STORIES.reactionBorder,
  },
  off: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.fieldEdgeOnLight,
  },
  offPressed: {
    backgroundColor: COLORS.whitePressed,
  },
  on: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  onPressed: {
    backgroundColor: COLORS.accentPressed,
    borderColor: COLORS.accentPressed,
  },
  count: {
    ...TYPE_ROLES.label,
  },
  message: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.errorOnLight,
  },
  prompt: {
    gap: SPACE.sm,
    padding: SPACE.lg,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.blushTile,
  },
  promptText: {
    ...TYPE_ROLES.body,
    color: COLORS.ink,
  },
  notNow: {
    alignSelf: 'center',
  },
});
