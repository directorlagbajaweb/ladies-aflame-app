/*
 * Delete account: the typed confirmation and what happens after the server
 * answers. Pure, tested (deleteAccount.test.ts).
 */
import { isOfflineError, PROBLEMS, type AuthProblem } from './errors';

/** The word typed to confirm. */
export const DELETE_WORD = 'DELETE';

/**
 * True once DELETE is typed: the letters exactly, in any case (phones often
 * capitalise only the first letter), with spaces before or after ignored.
 * Anything else, "DELET" or "DELETE IT", keeps the button disabled.
 */
export function isDeleteConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === DELETE_WORD;
}

export const DELETE_MESSAGES = {
  failed: "Your account wasn't deleted. Please try again.",
  // The database refused (it may not be set up to allow it). Nothing changed.
  unavailable: "Your account can't be deleted from the app right now. Nothing was deleted. Please try again later.",
  logInAgain: 'Please log in again, then delete your account.',
  deleted: 'Your account has been deleted.',
} as const;

/** What the sheet says when the delete didn't happen. Never repeats the server's words. */
export function deleteProblem(error: unknown): AuthProblem {
  if (isOfflineError(error)) return { kind: 'offline', message: PROBLEMS.offline };
  const e = (error ?? {}) as { code?: unknown; status?: unknown; message?: unknown };
  const code = typeof e.code === 'string' ? e.code : '';
  const status = typeof e.status === 'number' ? e.status : undefined;
  const message = typeof e.message === 'string' ? e.message : '';
  // Signed out underneath (the session ran out): auth.uid() is empty, so the
  // function raises 42501 'not signed in', or the API says 401.
  if (status === 401 || code === 'PGRST301' || /not signed in|jwt expired/i.test(message)) {
    return { kind: 'logInAgain', message: DELETE_MESSAGES.logInAgain };
  }
  // Permission denied (42501), or the function is missing (PGRST202, 42883).
  if (code === '42501' || code === 'PGRST202' || code === '42883' || /permission denied/i.test(message)) {
    return { kind: 'deleteUnavailable', message: DELETE_MESSAGES.unavailable };
  }
  return { kind: 'deleteFailed', message: DELETE_MESSAGES.failed };
}

export type DeleteDecision =
  | {
      /** Deleted on the server: sign out here and clear the account's data on this phone. */
      kind: 'deleted';
      signOut: true;
      clearLocalAccountData: true;
      banner: string;
    }
  | {
      /** Not deleted: the sheet stays open with the message, and nothing on this phone changes. */
      kind: 'kept';
      signOut: false;
      clearLocalAccountData: false;
      problem: AuthProblem;
    };

/** After rpc('delete_my_account'): its error, or null when it worked. */
export function decideAfterDelete(error: unknown): DeleteDecision {
  if (!error) {
    return { kind: 'deleted', signOut: true, clearLocalAccountData: true, banner: DELETE_MESSAGES.deleted };
  }
  return { kind: 'kept', signOut: false, clearLocalAccountData: false, problem: deleteProblem(error) };
}
