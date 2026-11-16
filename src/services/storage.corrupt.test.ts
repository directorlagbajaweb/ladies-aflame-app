// A damaged saved list: it is reported, never overwritten, and only set aside
// (backed up first) by "Start a new journal".
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CorruptJournalError,
  DAMAGED_BACKUP_PREFIX,
  deleteEntry,
  deleteUnreadableEntries,
  ENTRIES_KEY,
  getEntry,
  loadJournal,
  saveEntry,
  startNewJournal,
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

jest.mock('expo-crypto', () => require('@/testing/expoCryptoMock'));

const NOT_JSON = '[{"id":"a","text":"9f:ab"'; // cut off mid-write
const NOT_A_LIST = '{"id":"a","text":"9f:ab"}';

const raw = () => AsyncStorage.getItem(ENTRIES_KEY);
const backups = async () =>
  (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(DAMAGED_BACKUP_PREFIX)).sort();

beforeEach(async () => {
  await AsyncStorage.clear();
});

// The AsyncStorage test double's setItem is already a mock, so spying on it
// changes it in place. Write through multiSet instead, and put setItem back
// after each test.
const plainSet = async (key: string, value: string) => {
  await AsyncStorage.multiSet([[key, value]]);
};

afterEach(() => {
  jest.restoreAllMocks();
  (AsyncStorage.setItem as jest.Mock).mockImplementation(plainSet);
});

describe('reading the saved list', () => {
  it('nothing saved (null) is an empty journal', async () => {
    expect(await raw()).toBeNull();
    expect(await loadJournal()).toEqual({ entries: [], unreadable: 0 });
  });

  it.each([
    ['invalid JSON', NOT_JSON],
    ['a value that is not a list', NOT_A_LIST],
  ])('%s throws CorruptJournalError', async (_name, value) => {
    await AsyncStorage.setItem(ENTRIES_KEY, value);
    await expect(loadJournal()).rejects.toBeInstanceOf(CorruptJournalError);
  });

  it('one damaged item in a valid list is one unreadable entry', async () => {
    await saveEntry('fine');
    const list = JSON.parse((await raw()) ?? '[]');
    list.push({ id: 'broken', text: 'not ciphertext', createdAt: 1 });
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
    const { entries, unreadable } = await loadJournal();
    expect(entries.map((e) => e.text)).toEqual(['fine']);
    expect(unreadable).toBe(1);
  });

  it('a null item in a valid list is one unreadable entry, and lookups still work', async () => {
    const saved = await saveEntry('fine');
    const list = JSON.parse((await raw()) ?? '[]');
    list.push(null);
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
    expect((await loadJournal()).unreadable).toBe(1);
    expect((await getEntry(saved.id))?.text).toBe('fine');
  });
});

describe('a damaged list is never changed', () => {
  it.each([['invalid JSON', NOT_JSON], ['not a list', NOT_A_LIST]])(
    '%s: load, save, edit and delete all fail and leave the raw value as it was',
    async (_name, value) => {
      await AsyncStorage.setItem(ENTRIES_KEY, value);

      await expect(loadJournal()).rejects.toBeInstanceOf(CorruptJournalError);
      await expect(saveEntry('new words')).rejects.toBeInstanceOf(CorruptJournalError);
      await expect(updateEntry('a', 'changed')).rejects.toBeInstanceOf(CorruptJournalError);
      await expect(deleteEntry('a')).rejects.toBeInstanceOf(CorruptJournalError);
      await expect(deleteUnreadableEntries()).rejects.toBeInstanceOf(CorruptJournalError);
      await expect(getEntry('a')).rejects.toBeInstanceOf(CorruptJournalError);

      expect(await raw()).toBe(value);
      expect(await backups()).toEqual([]);
    }
  );
});

describe('startNewJournal', () => {
  it('backs up the raw value first, then starts an empty list', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1700000000000);
    await AsyncStorage.setItem(ENTRIES_KEY, NOT_JSON);
    const backupKey = `${DAMAGED_BACKUP_PREFIX}1700000000000`;

    // When the list is replaced, the backup must already hold the raw value.
    let backupWhenListReplaced: string | null | undefined;
    jest.spyOn(AsyncStorage, 'setItem').mockImplementation(async (key: string, value: string) => {
      if (key === ENTRIES_KEY) backupWhenListReplaced = await AsyncStorage.getItem(backupKey);
      return plainSet(key, value);
    });

    expect(await startNewJournal()).toBe(backupKey);

    expect(backupWhenListReplaced).toBe(NOT_JSON);
    expect(await AsyncStorage.getItem(backupKey)).toBe(NOT_JSON);
    expect(await raw()).toBe('[]');
    // The journal works again.
    await saveEntry('a fresh start');
    expect((await loadJournal()).entries.map((e) => e.text)).toEqual(['a fresh start']);
  });

  it('a failing backup leaves everything untouched', async () => {
    await AsyncStorage.setItem(ENTRIES_KEY, NOT_A_LIST);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));

    await expect(startNewJournal()).rejects.toThrow('disk full');

    expect(await raw()).toBe(NOT_A_LIST);
    expect(await backups()).toEqual([]);
  });

  it('a backup that cannot be confirmed leaves the list untouched', async () => {
    await AsyncStorage.setItem(ENTRIES_KEY, NOT_JSON);
    // The backup write stores something other than the raw value.
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockImplementation(async (key: string, value: string) =>
        plainSet(key, key.startsWith(DAMAGED_BACKUP_PREFIX) ? value.slice(1) : value)
      );

    await expect(startNewJournal()).rejects.toThrow('could not be confirmed');
    expect(await raw()).toBe(NOT_JSON);
  });

  it('a second backup does not overwrite the first', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1700000000000);
    await AsyncStorage.setItem(ENTRIES_KEY, NOT_JSON);
    const first = await startNewJournal();

    await AsyncStorage.setItem(ENTRIES_KEY, NOT_A_LIST); // damaged again, same moment
    const second = await startNewJournal();

    expect(second).not.toBe(first);
    expect(await AsyncStorage.getItem(first!)).toBe(NOT_JSON);
    expect(await AsyncStorage.getItem(second!)).toBe(NOT_A_LIST);
    expect(await backups()).toEqual([first, second].sort());
  });

  it('does nothing when the list is not damaged', async () => {
    await saveEntry('fine');
    const before = await raw();
    expect(await startNewJournal()).toBeNull();
    expect(await raw()).toBe(before);
    expect(await backups()).toEqual([]);
  });
});
