import AsyncStorage from '@react-native-async-storage/async-storage';

import { deleteAccountOnServer } from './accountDelete';
import { savedDevotionals } from './savedDevotionals';
import { savedVerses } from './savedVerses';
import { loadDoneDays, STREAK_KEY } from './streak';
import { loadOwner, loadQueue, STREAK_OWNER_KEY, STREAK_QUEUE_KEY } from './streakSync';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/services/supabase', () => ({ supabase: null }));

type Rpc = Parameters<typeof deleteAccountOnServer>[0];
const client = (answer: () => Promise<{ error: unknown }>, order: string[] = []) =>
  ({
    rpc: jest.fn(async (name: string) => {
      expect(name).toBe('delete_my_account');
      const result = await answer();
      order.push('server');
      return result;
    }),
  }) as unknown as Rpc;

const SAVES = {
  owner: 'user-a',
  items: [{ day: 1, title: 'T', reference: 'R', text: 'X', date: '2027-01-01', savedAt: 1 }],
  pending: {},
};
const VERSES = {
  owner: 'user-a',
  items: [{ book: 'JHN' as const, chapter: 3, verse: 16, text: 'X', savedAt: 1 }],
  pending: {},
};

beforeEach(async () => {
  await AsyncStorage.clear();
  await savedDevotionals.store.update(() => SAVES);
  await savedVerses.store.update(() => VERSES);
  await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(['2027-01-08', '2027-01-09']));
  await AsyncStorage.setItem(STREAK_OWNER_KEY, 'user-a');
  await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: 'user-a', days: ['2027-01-09'] }));
  await AsyncStorage.setItem('ladiesaflame.journal', 'ciphertext');
});

const streakUntouched = async () => {
  expect(await loadDoneDays()).toEqual(['2027-01-08', '2027-01-09']);
  expect(await loadOwner()).toBe('user-a');
  expect(savedDevotionals.store.get()).toEqual(SAVES);
  expect(savedVerses.store.get()).toEqual(VERSES);
  expect(await loadQueue()).toEqual({ user: 'user-a', days: ['2027-01-09'] });
};

describe('deleteAccountOnServer', () => {
  it('wipes the streak on this phone only after the server deleted the account', async () => {
    const order: string[] = [];
    const clear = jest.fn(async () => {
      order.push('clear');
    });
    const decision = await deleteAccountOnServer(client(async () => ({ error: null }), order), clear);
    expect(decision.kind).toBe('deleted');
    expect(order).toEqual(['server', 'clear']);
  });

  it('after a successful delete the streak starts from zero and the saves go; the journal stays', async () => {
    await deleteAccountOnServer(client(async () => ({ error: null })));
    expect(await loadDoneDays()).toEqual([]);
    expect(await loadOwner()).toBeNull();
    expect(await loadQueue()).toBeNull();
    expect(savedDevotionals.store.get()?.items).toEqual([]);
    expect(savedVerses.store.get()?.items).toEqual([]);
    expect(await AsyncStorage.getItem('ladiesaflame.journal')).toBe('ciphertext');
  });

  it.each([
    ['the server refuses', async () => ({ error: { code: '42501', message: 'permission denied' } })],
    ['offline', async () => ({ error: { name: 'AuthRetryableFetchError', message: 'Network request failed' } })],
    ['the session ran out', async () => ({ error: { status: 401, message: 'JWT expired' } })],
  ])('changes nothing on this phone when %s', async (_, answer) => {
    const clear = jest.fn(async () => {});
    const decision = await deleteAccountOnServer(client(answer), clear);
    expect(decision.kind).toBe('kept');
    expect(clear).not.toHaveBeenCalled();
    await deleteAccountOnServer(client(answer));
    await streakUntouched();
  });

  it('changes nothing on this phone when the call throws', async () => {
    const decision = await deleteAccountOnServer(
      client(async () => {
        throw new TypeError('Network request failed');
      })
    );
    expect(decision.kind).toBe('kept');
    await streakUntouched();
  });
});
