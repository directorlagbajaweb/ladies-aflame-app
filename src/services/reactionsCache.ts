import AsyncStorage from '@react-native-async-storage/async-storage';

import { REACTION_KINDS, type ReactionKind } from '@/content/stories/reactions';

/*
 * The signed-in person's own reactions (which stories they reacted to, and
 * how), kept on the phone per account so the final card shows them at once
 * and offline. Cleared when they sign out (Log out, Delete account, or the
 * session ends): AuthContext calls clearSavedReactions().
 */

const PREFIX = 'ladiesaflame.stories.reactions.';

export type SavedReactions = Record<string, ReactionKind[]>;

function clean(raw: unknown): SavedReactions {
  const out: SavedReactions = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [storyId, kinds] of Object.entries(raw)) {
    if (Array.isArray(kinds)) out[storyId] = REACTION_KINDS.filter((k) => kinds.includes(k));
  }
  return out;
}

export async function loadSavedReactions(userId: string): Promise<SavedReactions> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + userId);
    return raw ? clean(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveReactions(userId: string, all: SavedReactions): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + userId, JSON.stringify(all));
  } catch {
    // Only a cache: read from Supabase again next time.
  }
}

/** One story's reactions changed. */
export async function saveStoryReactions(userId: string, storyId: string, kinds: ReactionKind[]): Promise<void> {
  const all = await loadSavedReactions(userId);
  await saveReactions(userId, { ...all, [storyId]: kinds });
}

/** Forgets every account's saved reactions on this phone. */
export async function clearSavedReactions(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  } catch {
    // Only a cache.
  }
}
