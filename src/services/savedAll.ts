import { savedDevotionals } from '@/services/savedDevotionals';
import { savedVerses } from '@/services/savedVerses';

/* Everything someone saves, together, for signing in and out and Delete account. */

const LISTS = [savedDevotionals, savedVerses];

// Each list on its own: one failing never stops the other.
const each = async (task: (list: (typeof LISTS)[number]) => Promise<void>) => {
  await Promise.allSettled(LISTS.map(task));
};

export const syncSaves = (userId: string) => each((list) => list.sync(userId));
export const flushSaves = (userId: string) => each((list) => list.flush(userId));
export const savesBeforeLogOut = (userId: string) => each((list) => list.beforeLogOut(userId));
export const clearPhoneSaves = () => each((list) => list.clearPhone());
