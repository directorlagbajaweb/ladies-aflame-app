import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { decrypt, encrypt } from '@/utils/encrypt';

/*
 * Journal entries live on this phone only. The AES key is kept in SecureStore;
 * each entry's text is encrypted with it before anything is written, so only
 * ciphertext ever reaches AsyncStorage. Entry text is never logged.
 */

export type Entry = {
  id: string;
  text: string;
  createdAt: number;
  updatedAt?: number;
  // Devotional day the entry was written on. Older entries may not have one.
  day?: number;
};

// What is written to AsyncStorage: same shape, but `text` is ciphertext.
type StoredEntry = Entry;

// Entries are kept until the person deletes them; there is no automatic expiry.
export const ENTRIES_KEY = 'ladiesaflame.entries';
const ENCRYPTION_KEY_NAME = 'ladiesaflame.encryptionKey';
const KEY_BYTES = 32;

// The key lookup, shared so requests that arrive together make one
// SecureStore read. Only a found key is remembered; "no key" and read errors
// are forgotten, so the next request asks SecureStore again.
let keyLookup: Promise<string | null> | null = null;
// A key being created, shared so two saves on a fresh install make one key.
// A failure is forgotten, so the next save tries again.
let keyCreation: Promise<string> | null = null;

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/**
 * Whether entries can be saved here. SecureStore, which holds the key, exists
 * on iPhone and Android only, so this is false in a web browser. Without it we
 * never store anything, and never fall back to unencrypted storage.
 */
export async function isJournalAvailable(): Promise<boolean> {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * The stored key, or null when SecureStore says there is none. Never creates
 * a key. Throws if SecureStore can't be read.
 */
export function readKey(): Promise<string | null> {
  if (!keyLookup) {
    const lookup: Promise<string | null> = SecureStore.getItemAsync(ENCRYPTION_KEY_NAME).then(
      (key) => {
        if (!key && keyLookup === lookup) keyLookup = null;
        return key || null;
      },
      (error: unknown) => {
        if (keyLookup === lookup) keyLookup = null;
        throw error;
      }
    );
    keyLookup = lookup;
  }
  return keyLookup;
}

/**
 * The key for saving a new entry. Creates and stores one only when SecureStore
 * answers that there is no key; an existing key is never overwritten, and a
 * read error throws without creating anything. Only saveEntry calls this.
 */
export function getOrCreateKey(): Promise<string> {
  if (!keyCreation) {
    const creation = (async () => {
      const existing = await readKey();
      if (existing) return existing;
      const key = toHex(Crypto.getRandomBytes(KEY_BYTES));
      await SecureStore.setItemAsync(ENCRYPTION_KEY_NAME, key);
      keyLookup = Promise.resolve(key);
      return key;
    })();
    keyCreation = creation;
    creation.catch(() => {
      if (keyCreation === creation) keyCreation = null;
    });
  }
  return keyCreation;
}

/**
 * The saved list is damaged: not valid JSON, or not a list. Nothing reads past
 * it and nothing writes over it, so the raw value stays exactly as it was
 * (see startNewJournal). The message never contains entry text.
 */
export class CorruptJournalError extends Error {
  constructor() {
    super('The saved journal list is damaged');
    this.name = 'CorruptJournalError';
  }
}

/** Raw saved list: null means nothing was ever saved. */
const readRaw = () => AsyncStorage.getItem(ENTRIES_KEY);

function parseStored(raw: string | null | undefined): StoredEntry[] {
  // Nothing saved yet (AsyncStorage returns null; some test doubles undefined).
  if (raw == null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new CorruptJournalError();
  }
  if (!Array.isArray(parsed)) throw new CorruptJournalError();
  // A single damaged item in a valid list is just an unreadable entry.
  return parsed as StoredEntry[];
}

// Every save, edit and delete reads through this first, so a damaged list
// stops them before anything is written.
async function readStored(): Promise<StoredEntry[]> {
  return parseStored(await readRaw());
}

const writeStored = (entries: StoredEntry[]) =>
  AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));

// Changes are read-modify-write on one list, so run them one at a time to
// make sure a quick save and delete can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

export function saveEntry(text: string, options: { day?: number } = {}): Promise<Entry> {
  return serial(async () => {
    const key = await getOrCreateKey();
    const createdAt = Date.now();
    const stored: StoredEntry = {
      id: Crypto.randomUUID(),
      text: await encrypt(text, key),
      createdAt,
      ...(options.day !== undefined && { day: options.day }),
    };
    const entries = await readStored();
    entries.push(stored);
    await writeStored(entries);
    return { ...stored, text };
  });
}

/** Re-encrypts an entry with new text. Returns false if the entry no longer exists. */
export function updateEntry(id: string, text: string): Promise<boolean> {
  return serial(async () => {
    // Editing needs the key the entry was written with; never create one here.
    const key = await readKey();
    if (!key) throw new Error('No encryption key');
    const entries = await readStored();
    const index = entries.findIndex((e) => e?.id === id);
    if (index === -1) return false;
    entries[index] = { ...entries[index], text: await encrypt(text, key), updatedAt: Date.now() };
    await writeStored(entries);
    return true;
  });
}

/** Removes one entry. Returns false if it was already gone. */
export function deleteEntry(id: string): Promise<boolean> {
  return serial(async () => {
    const entries = await readStored();
    const remaining = entries.filter((e) => e?.id !== id);
    if (remaining.length === entries.length) return false;
    await writeStored(remaining);
    return true;
  });
}

async function decryptEntry(entry: StoredEntry, key: string | null): Promise<Entry | null> {
  if (!key || typeof entry?.text !== 'string') return null;
  try {
    return { ...entry, text: await decrypt(entry.text, key) };
  } catch {
    return null;
  }
}

export type JournalContents = {
  /** Entries whose text could be decrypted, oldest first. */
  entries: Entry[];
  /** How many stored entries could not be decrypted. */
  unreadable: number;
};

/**
 * Every entry that can be read, and how many cannot (corrupted, written by the
 * old XOR cipher, or encrypted with a key this phone no longer has, e.g. after
 * a restore from a backup). Unreadable entries are left exactly as they are:
 * nothing is changed or deleted here. Throws if storage itself can't be read.
 */
export async function loadJournal(): Promise<JournalContents> {
  // Read only: with no key, every stored entry counts as unreadable.
  const key = await readKey();
  const stored = await readStored();
  const decrypted = await Promise.all(stored.map((entry) => decryptEntry(entry, key)));
  const entries = decrypted.filter((entry): entry is Entry => entry !== null);
  return { entries, unreadable: stored.length - entries.length };
}

/** Readable entries only, oldest first. See loadJournal for the unreadable count. */
export async function getAllEntries(): Promise<Entry[]> {
  return (await loadJournal()).entries;
}

/**
 * Deletes only the entries that can't be decrypted now; every readable entry
 * stays. Returns how many were deleted. If the key can't be read, it throws
 * and nothing is deleted.
 */
export function deleteUnreadableEntries(): Promise<number> {
  return serial(async () => {
    const key = await readKey();
    const stored = await readStored();
    const readable = await Promise.all(
      stored.map(async (entry) => (await decryptEntry(entry, key)) !== null)
    );
    const remaining = stored.filter((_, i) => readable[i]);
    const deleted = stored.length - remaining.length;
    if (deleted > 0) await writeStored(remaining);
    return deleted;
  });
}

/** One entry, decrypted, or null if it doesn't exist or can't be read. */
export async function getEntry(id: string): Promise<Entry | null> {
  const key = await readKey();
  const entry = (await readStored()).find((e) => e?.id === id);
  return entry ? decryptEntry(entry, key) : null;
}

export const DAMAGED_BACKUP_PREFIX = 'ladiesaflame.entries.damaged.';

/**
 * "Start a new journal" for a damaged list: copies the raw saved value to a
 * new backup key (DAMAGED_BACKUP_PREFIX + timestamp), never touching an
 * existing backup, checks the copy, and only then starts an empty list. If
 * the copy fails, it throws and nothing is changed. If the list isn't damaged
 * (any more), it changes nothing. Returns the backup key, or null.
 */
export function startNewJournal(): Promise<string | null> {
  return serial(async () => {
    const raw = await readRaw();
    try {
      parseStored(raw);
      return null; // nothing damaged to set aside
    } catch (error) {
      if (!(error instanceof CorruptJournalError)) throw error;
    }
    let stamp = Date.now();
    while ((await AsyncStorage.getItem(DAMAGED_BACKUP_PREFIX + stamp)) != null) stamp += 1;
    const backupKey = DAMAGED_BACKUP_PREFIX + stamp;
    await AsyncStorage.setItem(backupKey, raw as string);
    if ((await AsyncStorage.getItem(backupKey)) !== raw) {
      throw new Error('The backup copy could not be confirmed');
    }
    await writeStored([]);
    return backupKey;
  });
}

// Removes the whole list, damaged or not. Not used by the app (tests only).
export async function clearAllEntries(): Promise<void> {
  await serial(() => AsyncStorage.removeItem(ENTRIES_KEY));
}
