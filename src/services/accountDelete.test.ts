import AsyncStorage from '@react-native-async-storage/async-storage';

import { deleteAccountOnServer } from './accountDelete';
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

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(['2027-01-08', '2027-01-09']));
  await AsyncStorage.setItem(STREAK_OWNER_KEY, 'user-a');
  await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: 'user-a', days: ['2027-01-09'] }));
  await AsyncStorage.setItem('ladiesaflame.journal', 'ciphertext');
});

const streakUntouched = async () => {
  expect(await loadDoneDays()).toEqual(['2027-01-08', '2027-01-09']);
  expect(await loadOwner()).toBe('user-a');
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

  it('after a successful delete the streak starts from zero; the journal stays', async () => {
    await deleteAccountOnServer(client(async () => ({ error: null })));
    expect(await loadDoneDays()).toEqual([]);
    expect(await loadOwner()).toBeNull();
    expect(await loadQueue()).toBeNull();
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
