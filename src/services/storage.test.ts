import AsyncStorage from '@react-native-async-storage/async-storage';

import { decrypt, encrypt } from '@/utils/encrypt';

import * as SecureStore from 'expo-secure-store';

import {
  clearAllEntries,
  deleteEntry,
  deleteUnreadableEntries,
  ENTRIES_KEY,
  getAllEntries,
  getEntry,
  getOrCreateKey,
  isJournalAvailable,
  loadJournal,
  saveEntry,
  updateEntry,
} from './storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    isAvailableAsync: jest.fn(async () => true),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
  };
});

// Real AES-256-GCM via Node's crypto; expo-crypto's native module isn't available in Jest.
jest.mock('expo-crypto', () => require('@/testing/expoCryptoMock'));

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-10-08T12:00:00Z').getTime();

async function saveAt(text: string, timestamp: number) {
  jest.setSystemTime(timestamp);
  await saveEntry(text);
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('retention', () => {
  it('keeps old entries: nothing expires after 30 days or a year', async () => {
    await saveAt('400 days old', NOW - 400 * DAY);
    await saveAt('45 days old', NOW - 45 * DAY);
    await saveAt('31 days old', NOW - 31 * DAY);
    await saveAt('29 days old', NOW - 29 * DAY);

    jest.setSystemTime(NOW);

    const texts = (await getAllEntries()).map((e) => e.text);
    expect(texts).toEqual(['400 days old', '45 days old', '31 days old', '29 days old']);
  });

  it('keeps old entries across a relaunch with the same stored key', async () => {
    await saveAt('from last year', NOW - 365 * DAY);

    // Simulate a later launch: launch work only loads the key, it never prunes.
    jest.setSystemTime(NOW + 30 * DAY);
    await getOrCreateKey();
    await saveAt('today', NOW + 30 * DAY);

    const texts = (await getAllEntries()).map((e) => e.text);
    expect(texts).toEqual(['from last year', 'today']);
  });

  it('returns an empty list when there are no entries', async () => {
    expect(await getAllEntries()).toEqual([]);
  });
});

describe('saveEntry / clearAllEntries', () => {
  it('stores text encrypted, never as plain text', async () => {
    await saveAt('I feel so alone tonight', NOW);

    const raw = (await AsyncStorage.getItem(ENTRIES_KEY)) ?? '';
    expect(raw).not.toContain('alone');
    expect((await getAllEntries())[0].text).toBe('I feel so alone tonight');
  });

  it('clears every entry', async () => {
    await saveAt('one', NOW);
    await saveAt('two', NOW);

    await clearAllEntries();

    expect(await getAllEntries()).toEqual([]);
  });

  it('skips entries that cannot be decrypted, such as old XOR entries', async () => {
    await saveAt('readable', NOW);
    const stored = JSON.parse((await AsyncStorage.getItem(ENTRIES_KEY)) ?? '[]');
    stored.push({ id: 'legacy', text: '0a1b2c3d', createdAt: NOW });
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(stored));

    const texts = (await getAllEntries()).map((e) => e.text);
    expect(texts).toEqual(['readable']);
  });
});

describe('updateEntry', () => {
  it('replaces the text, keeps it encrypted, and keeps id, date and day', async () => {
    jest.setSystemTime(NOW);
    const saved = await saveEntry('first draft', { day: 1 });

    jest.setSystemTime(NOW + DAY);
    expect(await updateEntry(saved.id, 'second thoughts')).toBe(true);

    const raw = (await AsyncStorage.getItem(ENTRIES_KEY)) ?? '';
    expect(raw).not.toContain('second');
    expect(raw).not.toContain('first draft');

    const entry = await getEntry(saved.id);
    expect(entry).toMatchObject({
      id: saved.id,
      text: 'second thoughts',
      createdAt: NOW,
      updatedAt: NOW + DAY,
      day: 1,
    });
  });

  it('returns false for an entry that does not exist', async () => {
    expect(await updateEntry('missing', 'text')).toBe(false);
    expect(await getAllEntries()).toEqual([]);
  });
});

describe('deleteEntry', () => {
  it('removes only that entry', async () => {
    jest.setSystemTime(NOW);
    const a = await saveEntry('keep me');
    const b = await saveEntry('delete me');

    expect(await deleteEntry(b.id)).toBe(true);

    const entries = await getAllEntries();
    expect(entries.map((e) => e.id)).toEqual([a.id]);
    expect(await getEntry(b.id)).toBeNull();
  });

  it('returns false when the entry is already gone', async () => {
    expect(await deleteEntry('missing')).toBe(false);
  });
});

describe('day field', () => {
  it('stores the devotional day when given, and leaves it out otherwise', async () => {
    jest.setSystemTime(NOW);
    const withDay = await saveEntry('day one thoughts', { day: 1 });
    const withoutDay = await saveEntry('no day');

    expect((await getEntry(withDay.id))?.day).toBe(1);
    expect((await getEntry(withoutDay.id))?.day).toBeUndefined();
  });
});

describe('isJournalAvailable', () => {
  it('follows SecureStore availability', async () => {
    expect(await isJournalAvailable()).toBe(true);
  });
});

describe('encrypt / decrypt', () => {
  // 32 bytes, as generated by getOrCreateKey.
  const key = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';

  it.each(['plain ascii', 'Pidgin: i don tire 🙏', 'naïve café — “quotes”', ''])(
    'round-trips %p',
    async (text) => {
      expect(await decrypt(await encrypt(text, key), key)).toBe(text);
    }
  );

  it('outputs iv:ciphertext with a fresh 12-byte IV on every call', async () => {
    const a = await encrypt('same text', key);
    const b = await encrypt('same text', key);

    expect(a).toMatch(/^[0-9a-f]{24}:[0-9a-f]+$/);
    expect(a.split(':')[0]).not.toBe(b.split(':')[0]);
    expect(a).not.toBe(b);
  });

  it('rejects tampered ciphertext', async () => {
    const [iv, cipher] = (await encrypt('do not change me', key)).split(':');
    const flipped = (parseInt(cipher[0], 16) ^ 1).toString(16) + cipher.slice(1);

    await expect(decrypt(`${iv}:${flipped}`, key)).rejects.toThrow();
  });

  it('rejects the wrong key', async () => {
    const payload = await encrypt('secret', key);
    const otherKey = 'ff'.repeat(32);

    await expect(decrypt(payload, otherKey)).rejects.toThrow();
  });
});

describe('unreadable entries', () => {
  // Entries this phone can't decrypt: an old XOR entry and one encrypted with
  // another key (as after a restore from a backup).
  async function addUnreadable() {
    const stored = JSON.parse((await AsyncStorage.getItem(ENTRIES_KEY)) ?? '[]');
    const otherKey = 'ab'.repeat(32);
    stored.push({ id: 'legacy', text: '0a1b2c3d', createdAt: NOW });
    stored.push({ id: 'other-key', text: await encrypt('from another phone', otherKey), createdAt: NOW });
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(stored));
    return stored.length;
  }
  const storedIds = async () =>
    JSON.parse((await AsyncStorage.getItem(ENTRIES_KEY)) ?? '[]').map((e: { id: string }) => e.id);

  it('counts readable and unreadable entries', async () => {
    await saveAt('one', NOW);
    await saveAt('two', NOW + 1);
    await addUnreadable();
    const { entries, unreadable } = await loadJournal();
    expect(entries.map((e) => e.text)).toEqual(['one', 'two']);
    expect(unreadable).toBe(2);
  });

  it('counts all as unreadable when none can be opened', async () => {
    await addUnreadable();
    expect(await loadJournal()).toEqual({ entries: [], unreadable: 2 });
  });

  it('deletes and changes nothing when entries are unreadable', async () => {
    await saveAt('kept', NOW);
    await addUnreadable();
    const before = await AsyncStorage.getItem(ENTRIES_KEY);
    await loadJournal();
    await getAllEntries();
    expect(await AsyncStorage.getItem(ENTRIES_KEY)).toBe(before);
  });

  it('the delete action removes only the unreadable entries', async () => {
    await saveAt('first', NOW);
    await addUnreadable();
    await saveAt('last', NOW + 2);
    const readableIds = (await loadJournal()).entries.map((e) => e.id);

    expect(await deleteUnreadableEntries()).toBe(2);

    expect(await storedIds()).toEqual(readableIds);
    expect((await loadJournal()).entries.map((e) => e.text)).toEqual(['first', 'last']);
    expect((await loadJournal()).unreadable).toBe(0);
  });

  it('the delete action leaves storage untouched when everything is readable', async () => {
    await saveAt('only', NOW);
    const before = await AsyncStorage.getItem(ENTRIES_KEY);
    expect(await deleteUnreadableEntries()).toBe(0);
    expect(await AsyncStorage.getItem(ENTRIES_KEY)).toBe(before);
  });

  it('deletes nothing when the key cannot be read', async () => {
    await saveAt('kept', NOW);
    await addUnreadable();
    const before = await AsyncStorage.getItem(ENTRIES_KEY);
    // A fresh module has no cached key, so it must ask SecureStore, which fails.
    let fresh!: typeof import('./storage');
    jest.isolateModules(() => {
      fresh = require('./storage');
    });
    (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error('keychain locked'));
    await expect(fresh.deleteUnreadableEntries()).rejects.toThrow('keychain locked');
    expect(await AsyncStorage.getItem(ENTRIES_KEY)).toBe(before);
  });

  it('a storage read error is thrown, not shown as an empty journal', async () => {
    const spy = jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadJournal()).rejects.toThrow('disk');
    spy.mockRestore();
  });
});
