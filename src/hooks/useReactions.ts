import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

import {
  confirmReaction,
  countOf,
  kindsFromMine,
  mergeCounts,
  mineFromKinds,
  NO_COUNTS,
  NONE_MINE,
  reactionA11yLabel,
  reactionDecision,
  REACTION_SAVE_FAILED,
  toggleReaction,
  undoReaction,
  type ReactionKind,
  type ReactionState,
} from '@/content/stories/reactions';
import type { Story } from '@/content/stories/types';
import { useOptionalAuth } from '@/context/AuthContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { loadSavedReactions, saveReactions, saveStoryReactions } from '@/services/reactionsCache';
import { fetchMyReactions, fetchStoryStats, setReaction } from '@/services/storiesApi';
import { loadIndex, saveCounts } from '@/services/storiesCache';

export type ReactionsApi = {
  state: ReactionState;
  /** What a tap does: react (signed in), prompt (a guest), or nothing (no accounts in this build). */
  decision: 'react' | 'prompt' | 'none';
  /** The guest prompt is open. */
  promptOpen: boolean;
  closePrompt: () => void;
  /** "Couldn't save your reaction…", shown under the pills until the next tap. */
  message: string | null;
  /** The reaction tapped last, for the pop. */
  popped: { kind: ReactionKind; at: number } | null;
  tap: (kind: ReactionKind) => void;
};

/**
 * One story's reactions on the final card. Shows the saved counts and (signed
 * in) the saved own reactions at once, then the latest from Supabase. A tap
 * changes the pill at once, then set_reaction() confirms with the real counts;
 * if it fails the change is undone and a short message shows.
 */
export function useReactions(story: Pick<Story, 'id' | 'slug'>): ReactionsApi {
  const auth = useOptionalAuth();
  const reduceMotion = useReduceMotion();
  const configured = auth?.configured ?? false;
  const signedIn = auth?.status === 'signedIn';
  const userId = signedIn ? (auth?.userId ?? null) : null;
  const decision = reactionDecision({ configured, signedIn: signedIn && !!userId });

  const [state, setState] = useState<ReactionState>({ counts: NO_COUNTS, mine: NONE_MINE });
  const [promptOpen, setPromptOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [popped, setPopped] = useState<ReactionsApi['popped']>(null);
  const stateRef = useRef(state);
  const pending = useRef(new Set<ReactionKind>());
  const mounted = useRef(true);

  const update = useCallback((next: ReactionState | ((s: ReactionState) => ReactionState)) => {
    const value = typeof next === 'function' ? next(stateRef.current) : next;
    stateRef.current = value;
    if (mounted.current) setState(value);
    return value;
  }, []);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  // Saved first (works offline), then the latest.
  useEffect(() => {
    let active = true;
    (async () => {
      const [index, saved] = await Promise.all([loadIndex(), userId ? loadSavedReactions(userId) : null]);
      if (!active) return;
      update((s) => ({
        counts: index?.counts[story.slug] ?? s.counts,
        mine: saved ? mineFromKinds(saved[story.id] ?? []) : NONE_MINE,
      }));
      if (!configured) return;
      const [counts, mine] = await Promise.all([
        fetchStoryStats(story.id).catch(() => null),
        userId ? fetchMyReactions().catch(() => null) : null,
      ]);
      if (!active || pending.current.size > 0) return;
      update((s) => ({
        counts: counts ?? s.counts,
        mine: mine ? mineFromKinds(mine[story.id] ?? []) : s.mine,
      }));
      if (counts) saveCounts(story.slug, counts);
      if (mine && userId) saveReactions(userId, mine);
    })();
    return () => {
      active = false;
    };
  }, [configured, userId, story.id, story.slug, update]);

  const tap = useCallback(
    (kind: ReactionKind) => {
      if (decision === 'none') return;
      if (decision === 'prompt') {
        setPromptOpen(true);
        return;
      }
      // One save at a time per reaction: a second tap while it saves is ignored.
      if (pending.current.has(kind) || !userId) return;
      setMessage(null);
      const toggled = toggleReaction(stateRef.current, kind);
      const { on } = toggled;
      update({ counts: toggled.counts, mine: toggled.mine });
      if (!reduceMotion) {
        setPopped({ kind, at: Date.now() });
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      AccessibilityInfo.announceForAccessibility(reactionA11yLabel(kind, countOf(toggled.counts, kind), on));
      pending.current.add(kind);
      setReaction(story.id, kind, on)
        .then((server) => {
          const next = update((s) => confirmReaction(s, kind, on, mergeCounts(server), [...pending.current]));
          saveCounts(story.slug, next.counts);
          saveStoryReactions(userId, story.id, kindsFromMine(next.mine));
        })
        .catch(() => {
          const next = update((s) => undoReaction(s, kind, on));
          if (mounted.current) setMessage(REACTION_SAVE_FAILED);
          AccessibilityInfo.announceForAccessibility(
            `${REACTION_SAVE_FAILED} ${reactionA11yLabel(kind, countOf(next.counts, kind), next.mine[kind])}`
          );
        })
        .finally(() => {
          pending.current.delete(kind);
        });
    },
    [decision, userId, reduceMotion, story.id, story.slug, update]
  );

  return {
    state,
    decision,
    promptOpen: promptOpen && decision === 'prompt',
    closePrompt: useCallback(() => setPromptOpen(false), []),
    message,
    popped,
    tap,
  };
}
