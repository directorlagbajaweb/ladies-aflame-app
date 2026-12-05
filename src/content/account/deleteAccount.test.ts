import { decideAfterDelete, DELETE_MESSAGES, deleteProblem, isDeleteConfirmed } from './deleteAccount';
import { PROBLEMS } from './errors';

describe('isDeleteConfirmed', () => {
  it('accepts DELETE in any case, with spaces around it', () => {
    for (const typed of ['DELETE', 'delete', 'Delete', '  DELETE ', 'DeLeTe']) {
      expect(isDeleteConfirmed(typed)).toBe(true);
    }
  });

  it('refuses anything else', () => {
    for (const typed of ['', 'DELET', 'DELETEE', 'DELETE IT', 'D E L E T E', 'delete account', 'DELETE.', 'yes']) {
      expect(isDeleteConfirmed(typed)).toBe(false);
    }
  });
});

describe('deleteProblem', () => {
  it('says offline for network failures', () => {
    expect(deleteProblem({ name: 'TypeError', message: 'Network request failed' })).toEqual({
      kind: 'offline',
      message: PROBLEMS.offline,
    });
  });

  it('asks to log in again when the session has run out', () => {
    for (const e of [
      { code: '42501', message: 'not signed in' },
      { code: 'PGRST301', message: 'JWT expired' },
      { status: 401, message: '' },
    ]) {
      expect(deleteProblem(e)).toEqual({ kind: 'logInAgain', message: DELETE_MESSAGES.logInAgain });
    }
  });

  it('says it is unavailable when the database refuses or the function is missing', () => {
    for (const e of [
      { code: '42501', message: 'permission denied for table users' },
      { code: 'PGRST202', message: 'Could not find the function public.delete_my_account' },
      { code: '42883', message: 'function does not exist' },
    ]) {
      expect(deleteProblem(e)).toEqual({ kind: 'deleteUnavailable', message: DELETE_MESSAGES.unavailable });
    }
  });

  it('falls back to a general message and never repeats the server', () => {
    const problem = deleteProblem({ code: 'XX000', message: 'internal detail about users table' });
    expect(problem).toEqual({ kind: 'deleteFailed', message: DELETE_MESSAGES.failed });
    expect(deleteProblem(undefined).kind).toBe('deleteFailed');
  });
});

describe('decideAfterDelete', () => {
  it('signs out and clears the account data on this phone only when the server deleted it', () => {
    expect(decideAfterDelete(null)).toEqual({
      kind: 'deleted',
      signOut: true,
      clearLocalAccountData: true,
      banner: 'Your account has been deleted.',
    });
  });

  it('changes nothing on this phone when the delete failed, and keeps the sheet open', () => {
    for (const e of [{ name: 'TypeError', message: 'Network request failed' }, { code: '42501', message: 'permission denied' }, new Error('x')]) {
      const decision = decideAfterDelete(e);
      expect(decision).toMatchObject({ kind: 'kept', signOut: false, clearLocalAccountData: false });
    }
  });
});
