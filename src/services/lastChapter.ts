import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseChapterRef, type ChapterRef } from '@/content/bible/navigation';

/*
 * The last Bible chapter opened, for Home's "Continue in the Bible" card.
 * Saved in AsyncStorage as {"book":"JHN","chapter":3}. It holds no writing,
 * so like the streak it is not encrypted. Nothing here is logged or sent.
 */

export const LAST_CHAPTER_KEY = 'ladiesaflame.lastChapter';

/**
 * A saved value, checked against the bundled Bible index: an unknown book, a
 * chapter the book doesn't have, or damaged JSON gives null.
 */
export function parseLastChapter(raw: string | null | undefined): ChapterRef | null {
  if (raw == null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const { book, chapter } = value as { book?: unknown; chapter?: unknown };
  if (typeof chapter !== 'number' || !Number.isInteger(chapter)) return null;
  return parseChapterRef(book, String(chapter));
}

/** Called when a chapter has opened. */
export async function saveLastChapter({ book, chapter }: ChapterRef): Promise<void> {
  await AsyncStorage.setItem(LAST_CHAPTER_KEY, JSON.stringify({ book, chapter }));
}

/** The last chapter opened, or null when there is none or it can't be read. */
export async function loadLastChapter(): Promise<ChapterRef | null> {
  try {
    return parseLastChapter(await AsyncStorage.getItem(LAST_CHAPTER_KEY));
  } catch {
    return null;
  }
}
