import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { decrypt } from '@/utils/encrypt';

import { lastEntryDate, newestCreatedAt } from './journalSummary';
import { ENTRIES_KEY } from './storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Every way to reach the key or the text. None may be called.
jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));
jest.mock('@/utils/encrypt', () => ({ decrypt: jest.fn(), encrypt: jest.fn() }));
jest.mock('expo-crypto', () => ({ getRandomBytes: jest.fn() }));

const stored = (entries: unknown) => AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

afterEach(() => {
  expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  expect(SecureStore.isAvailableAsync).not.toHaveBeenCalled();
  expect(decrypt).not.toHaveBeenCalled();
});

describe('lastEntryDate', () => {
  it('is the newest createdAt, whatever the order', async () => {
    await stored([
      { id: 'a', text: 'cipher-a', createdAt: 1000 },
      { id: 'c', text: 'cipher-c', createdAt: 3000, updatedAt: 9000 },
      { id: 'b', text: 'cipher-b', createdAt: 2000 },
    ]);
    expect(await lastEntryDate()).toBe(3000);
  });

  it('is null with no entries', async () => {
    expect(await lastEntryDate()).toBeNull();
    await stored([]);
    expect(await lastEntryDate()).toBeNull();
  });

  it('is null for a damaged list', async () => {
    await AsyncStorage.setItem(ENTRIES_KEY, '{not json');
    expect(await lastEntryDate()).toBeNull();
    await stored({ id: 'a', createdAt: 1 });
    expect(await lastEntryDate()).toBeNull();
  });

  it('skips damaged items and keeps the rest', () => {
    expect(
      newestCreatedAt(JSON.stringify([null, 'x', { createdAt: 'soon' }, { createdAt: 5 }]))
    ).toBe(5);
    expect(newestCreatedAt(JSON.stringify([null, { text: 'x' }]))).toBeNull();
  });

  it('is null when storage fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await lastEntryDate()).toBeNull();
  });
});
