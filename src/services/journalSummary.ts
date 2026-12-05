import AsyncStorage from '@react-native-async-storage/async-storage';

import { ENTRIES_KEY } from '@/services/storage';

/*
 * What Home shows about the journal: the date of the newest entry, nothing
 * more. It reads only each stored entry's `createdAt`, which is stored
 * unencrypted. It never reads the key, never decrypts, and never looks at
 * any entry's text.
 */

/** The newest `createdAt` in a saved list, or null for none or a damaged list. */
export function newestCreatedAt(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(list)) return null;
  let newest: number | null = null;
  for (const item of list) {
    const createdAt = (item as { createdAt?: unknown } | null)?.createdAt;
    if (typeof createdAt === 'number' && Number.isFinite(createdAt)) {
      newest = newest === null ? createdAt : Math.max(newest, createdAt);
    }
  }
  return newest;
}

/** When the newest journal entry was written, or null. Never throws. */
export async function lastEntryDate(): Promise<number | null> {
  try {
    return newestCreatedAt(await AsyncStorage.getItem(ENTRIES_KEY));
  } catch {
    return null;
  }
}
