import type { SupabaseClient } from '@supabase/supabase-js';

import { decideAfterDelete, type DeleteDecision } from '@/content/account/deleteAccount';
import { clearPhoneStreak } from '@/services/streakSync';

/**
 * Delete account on the server (delete_my_account), then, only if that
 * worked, wipes the streak on this phone so it starts again from zero. If the
 * server didn't delete, nothing on this phone changes. The journal, its key
 * and reminders are never touched. Tested in accountDelete.test.ts.
 */
export async function deleteAccountOnServer(
  client: Pick<SupabaseClient, 'rpc'>,
  clearStreak: () => Promise<void> = clearPhoneStreak
): Promise<DeleteDecision> {
  let error: unknown = null;
  try {
    ({ error } = await client.rpc('delete_my_account'));
  } catch (thrown) {
    error = thrown;
  }
  const decision = decideAfterDelete(error);
  if (decision.kind === 'deleted') await clearStreak();
  return decision;
}
