import type { SupabaseClient } from '@supabase/supabase-js';

import { decideAfterDelete, type DeleteDecision } from '@/content/account/deleteAccount';
import { clearPhoneSaves } from '@/services/savedAll';
import { clearPhoneStreak } from '@/services/streakSync';

/** What this phone kept for the account: the streak, saved devotionals and saved verses. */
async function clearPhoneAccountData(): Promise<void> {
  await Promise.all([clearPhoneStreak(), clearPhoneSaves()]);
}

/**
 * Delete account on the server (delete_my_account), then, only if that
 * worked, wipes the streak (it starts again from zero) and the saved
 * devotionals and Bible verses on this phone. If the
 * server didn't delete, nothing on this phone changes. The journal, its key
 * and reminders are never touched. Tested in accountDelete.test.ts.
 */
export async function deleteAccountOnServer(
  client: Pick<SupabaseClient, 'rpc'>,
  clearPhone: () => Promise<void> = clearPhoneAccountData
): Promise<DeleteDecision> {
  let error: unknown = null;
  try {
    ({ error } = await client.rpc('delete_my_account'));
  } catch (thrown) {
    error = thrown;
  }
  const decision = decideAfterDelete(error);
  if (decision.kind === 'deleted') await clearPhone();
  return decision;
}
