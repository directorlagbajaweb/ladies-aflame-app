import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { decrypt, encrypt } from '@/utils/encrypt';

/*
 * Where Supabase keeps the signed-in session on the phone. The session holds
 * a long-lived refresh token, so it is encrypted (AES-256-GCM, as the
 * journal) before it is written: the key lives in SecureStore and only
 * ciphertext reaches AsyncStorage. (A session is often too big for
 * SecureStore itself.) Its own key, separate from the journal's.
 *
 * Anything unreadable counts as "no session": the person is simply signed
 * out. Nothing here is logged.
 */

const KEY_NAME = 'ladiesaflame.sessionKey';
const PREFIX = 'ladiesaflame.session.';
const KEY_BYTES = 32;

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

let keyPromise: Promise<string> | null = null;

/** The session key, created the first time a session is saved. */
function sessionKey(create: boolean): Promise<string | null> {
  if (keyPromise) return keyPromise;
  return SecureStore.getItemAsync(KEY_NAME).then(async (existing) => {
    if (existing) {
      keyPromise = Promise.resolve(existing);
      return existing;
    }
    if (!create) return null;
    const key = toHex(Crypto.getRandomBytes(KEY_BYTES));
    await SecureStore.setItemAsync(KEY_NAME, key);
    keyPromise = Promise.resolve(key);
    return key;
  });
}

/** The storage Supabase's client is given (getItem, setItem, removeItem). */
export const encryptedSessionStorage = {
  async getItem(name: string): Promise<string | null> {
    try {
      const stored = await AsyncStorage.getItem(PREFIX + name);
      if (!stored) return null;
      const key = await sessionKey(false);
      if (!key) return null;
      return await decrypt(stored, key);
    } catch {
      return null;
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    const key = await sessionKey(true);
    await AsyncStorage.setItem(PREFIX + name, await encrypt(value, key!));
  },

  async removeItem(name: string): Promise<void> {
    await AsyncStorage.removeItem(PREFIX + name);
  },
};

/** Tests only: forget the remembered key. */
export function resetSessionKeyForTests() {
  keyPromise = null;
}
