// Encryption key handling: one shared lookup, never overwritten, created only
// when saving. Each test loads a fresh copy of the storage module, so nothing
// is remembered between tests.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    isAvailableAsync: jest.fn(async () => true),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
  };
});

jest.mock('expo-crypto', () => require('@/testing/expoCryptoMock'));

type Storage = typeof import('./storage');
type SecureStoreMock = {
  __store: Map<string, string>;
  getItemAsync: jest.Mock;
  setItemAsync: jest.Mock;
};

const KEY_NAME = 'ladiesaflame.encryptionKey';
const EXISTING = 'cd'.repeat(32);

function fresh(): { storage: Storage; secure: SecureStoreMock; asyncStorage: typeof import('@react-native-async-storage/async-storage').default } {
  let loaded!: ReturnType<typeof fresh>;
  jest.isolateModules(() => {
    loaded = {
      storage: require('./storage'),
      secure: require('expo-secure-store'),
      asyncStorage: ((m) => m.default ?? m)(require('@react-native-async-storage/async-storage')),
    };
  });
  return loaded;
}

let t: ReturnType<typeof fresh>;

beforeEach(async () => {
  t = fresh();
  t.secure.__store.clear();
  t.secure.getItemAsync.mockClear();
  t.secure.setItemAsync.mockClear();
  await t.asyncStorage.clear();
});

describe('getOrCreateKey', () => {
  it('two simultaneous requests on a fresh install create one key and save it once', async () => {
    const [a, b] = await Promise.all([t.storage.getOrCreateKey(), t.storage.getOrCreateKey()]);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(b).toBe(a);
    expect(t.secure.setItemAsync).toHaveBeenCalledTimes(1);
    expect(t.secure.getItemAsync).toHaveBeenCalledTimes(1);
    expect(t.secure.__store.get(KEY_NAME)).toBe(a);
  });

  it('returns an existing key and never overwrites it', async () => {
    t.secure.__store.set(KEY_NAME, EXISTING);
    expect(await t.storage.getOrCreateKey()).toBe(EXISTING);
    await t.storage.saveEntry('hello');
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
    expect(t.secure.__store.get(KEY_NAME)).toBe(EXISTING);
  });

  it('a read error never creates a key, and the next request retries and succeeds', async () => {
    t.secure.__store.set(KEY_NAME, EXISTING);
    t.secure.getItemAsync.mockRejectedValueOnce(new Error('keychain locked'));
    await expect(t.storage.getOrCreateKey()).rejects.toThrow('keychain locked');
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();

    expect(await t.storage.getOrCreateKey()).toBe(EXISTING);
    expect(t.secure.getItemAsync).toHaveBeenCalledTimes(2);
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
  });

  it('a read error on a fresh install creates nothing; the next request then creates the key', async () => {
    t.secure.getItemAsync.mockRejectedValueOnce(new Error('keychain locked'));
    await expect(t.storage.getOrCreateKey()).rejects.toThrow();
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
    const key = await t.storage.getOrCreateKey();
    expect(t.secure.setItemAsync).toHaveBeenCalledTimes(1);
    expect(t.secure.__store.get(KEY_NAME)).toBe(key);
  });

  it('a failed save of a new key is not remembered: the next request tries again', async () => {
    t.secure.setItemAsync.mockRejectedValueOnce(new Error('write failed'));
    await expect(t.storage.getOrCreateKey()).rejects.toThrow('write failed');
    expect(t.secure.__store.has(KEY_NAME)).toBe(false);

    const key = await t.storage.getOrCreateKey();
    expect(t.secure.setItemAsync).toHaveBeenCalledTimes(2);
    expect(t.secure.__store.get(KEY_NAME)).toBe(key);
    expect(await t.storage.readKey()).toBe(key);
  });
});

describe('reading never creates a key', () => {
  it('reading the journal with no key creates no key', async () => {
    expect(await t.storage.loadJournal()).toEqual({ entries: [], unreadable: 0 });
    expect(await t.storage.getAllEntries()).toEqual([]);
    expect(await t.storage.getEntry('missing')).toBeNull();
    expect(await t.storage.readKey()).toBeNull();
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
    expect(t.secure.__store.has(KEY_NAME)).toBe(false);
  });

  it('with entries but no key, they count as unreadable and no key is created', async () => {
    await t.storage.saveEntry('written before a restore');
    const raw = await t.asyncStorage.getItem(t.storage.ENTRIES_KEY);
    // A restore from a backup: the entries come back, the key does not.
    t = fresh();
    t.secure.__store.clear();
    t.secure.setItemAsync.mockClear();
    await t.asyncStorage.setItem(t.storage.ENTRIES_KEY, raw ?? '[]');

    expect(await t.storage.loadJournal()).toEqual({ entries: [], unreadable: 1 });
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
  });

  it('editing an entry with no key fails instead of creating one', async () => {
    await expect(t.storage.updateEntry('any', 'text')).rejects.toThrow('No encryption key');
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
  });

  it('"no key" is not remembered: a key saved later is found', async () => {
    expect(await t.storage.readKey()).toBeNull();
    t.secure.__store.set(KEY_NAME, EXISTING);
    expect(await t.storage.readKey()).toBe(EXISTING);
  });
});

describe('saving', () => {
  it('saving creates exactly one key, even for two saves at once', async () => {
    await Promise.all([t.storage.saveEntry('one'), t.storage.saveEntry('two')]);
    expect(t.secure.setItemAsync).toHaveBeenCalledTimes(1);
    const texts = (await t.storage.getAllEntries()).map((e) => e.text).sort();
    expect(texts).toEqual(['one', 'two']);
  });
});

describe('deleting unreadable entries', () => {
  it('deletes nothing when the key read fails', async () => {
    t.secure.__store.set(KEY_NAME, EXISTING);
    await t.storage.saveEntry('kept');
    const stored = JSON.parse((await t.asyncStorage.getItem(t.storage.ENTRIES_KEY)) ?? '[]');
    stored.push({ id: 'damaged', text: '0a1b2c3d', createdAt: 1 });
    await t.asyncStorage.setItem(t.storage.ENTRIES_KEY, JSON.stringify(stored));
    const before = await t.asyncStorage.getItem(t.storage.ENTRIES_KEY);

    // A new launch: nothing cached, and the keychain read fails.
    const raw = before ?? '[]';
    t = fresh();
    await t.asyncStorage.setItem(t.storage.ENTRIES_KEY, raw);
    t.secure.getItemAsync.mockRejectedValueOnce(new Error('keychain locked'));

    await expect(t.storage.deleteUnreadableEntries()).rejects.toThrow('keychain locked');
    expect(await t.asyncStorage.getItem(t.storage.ENTRIES_KEY)).toBe(raw);
    expect(t.secure.setItemAsync).not.toHaveBeenCalled();
  });
});
