// The Supabase session is stored encrypted: only ciphertext in AsyncStorage,
// the key in SecureStore, and anything unreadable reads as signed out.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
  };
});

jest.mock('expo-crypto', () => require('@/testing/expoCryptoMock'));

import AsyncStorageModule from '@react-native-async-storage/async-storage';

import { encryptedSessionStorage as storage, resetSessionKeyForTests } from './sessionStorage';

const AsyncStorage = AsyncStorageModule as unknown as {
  getItem(k: string): Promise<string | null>;
  setItem(k: string, v: string): Promise<void>;
  clear(): Promise<void>;
};
const secure = require('expo-secure-store') as { __store: Map<string, string> };

const SESSION = JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r-123', user: { email: 'grace@example.org' } });

beforeEach(async () => {
  await AsyncStorage.clear();
  secure.__store.clear();
  resetSessionKeyForTests();
});

describe('encryptedSessionStorage', () => {
  it('reads back what it saved', async () => {
    await storage.setItem('sb-auth-token', SESSION);
    expect(await storage.getItem('sb-auth-token')).toBe(SESSION);
  });

  it('writes only ciphertext to AsyncStorage, with the key in SecureStore', async () => {
    await storage.setItem('sb-auth-token', SESSION);
    const raw = await AsyncStorage.getItem('ladiesaflame.session.sb-auth-token');
    expect(raw).toBeTruthy();
    expect(raw).not.toContain('refresh_token');
    expect(raw).not.toContain('grace@example.org');
    expect(secure.__store.get('ladiesaflame.sessionKey')).toMatch(/^[0-9a-f]{64}$/);
    // Never the journal's key.
    expect(secure.__store.has('ladiesaflame.encryptionKey')).toBe(false);
  });

  it('is signed out when nothing is saved, after removal, or when the key is gone', async () => {
    expect(await storage.getItem('sb-auth-token')).toBeNull();
    await storage.setItem('sb-auth-token', SESSION);
    await storage.removeItem('sb-auth-token');
    expect(await storage.getItem('sb-auth-token')).toBeNull();

    await storage.setItem('sb-auth-token', SESSION);
    secure.__store.clear();
    resetSessionKeyForTests();
    expect(await storage.getItem('sb-auth-token')).toBeNull();
  });

  it('is signed out when the stored value is damaged', async () => {
    await storage.setItem('sb-auth-token', SESSION);
    await AsyncStorage.setItem('ladiesaflame.session.sb-auth-token', 'not-encrypted');
    expect(await storage.getItem('sb-auth-token')).toBeNull();
  });

  it('keeps one key for every save', async () => {
    await storage.setItem('a', '1');
    const key = secure.__store.get('ladiesaflame.sessionKey');
    resetSessionKeyForTests();
    await storage.setItem('b', '2');
    expect(secure.__store.get('ladiesaflame.sessionKey')).toBe(key);
    expect(await storage.getItem('a')).toBe('1');
  });
});
