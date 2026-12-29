import AsyncStorage from '@react-native-async-storage/async-storage';

import { fakeSavedServer } from '@/testing/fakeSavedServer';

import { createLocalStore } from './localStore';
import { READ_PAGE } from './savedSync';
import { savedVerses, verseReference, type SavedVerse } from './savedVerses';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/services/supabase', () => ({ supabase: null }));

const A = 'user-a';
const john: SavedVerse = { book: 'JHN', chapter: 3, verse: 16, text: 'For God so loved the world', savedAt: 1000 };
const psalm: SavedVerse = { book: 'PSA', chapter: 23, verse: 1, text: 'The LORD is my shepherd', savedAt: 2000 };
const { store, setSaved, sync, clearPhone, parse } = savedVerses;
const newServer = () => fakeSavedServer('saved_verses', 'verse_id');
const onPhone = () => store.get()!.items;

beforeEach(() => clearPhone());

it('names a verse as the reader does', () => {
  expect([john, psalm].map(verseReference)).toEqual(['John 3:16', 'Psalm 23:1']);
});

it('reads back only real verses, each once', () => {
  const items = [john, john, null, 'x', { ...john, book: 'XYZ' }, { ...john, verse: 99 }, { ...john, verse: 2, text: 5 }];
  expect(parse({ items }).items).toEqual([john]);
  expect(parse(null)).toEqual({ owner: null, items: [], pending: {} });
});

it("keeps a guest's verses on the phone only", async () => {
  const server = newServer();
  await setSaved(john, true, null, server.deps);
  await setSaved(psalm, true, null, server.deps);
  await setSaved(john, false, null, server.deps);
  expect(JSON.parse((await AsyncStorage.getItem('ladiesaflame.savedVerses'))!).items).toEqual([psalm]);
  expect(server.state.calls).toBe(0);
});

it('signed in, saves to and removes from the account', async () => {
  const server = newServer();
  await setSaved(john, true, A, server.deps);
  expect(server.state.rows).toEqual([
    {
      user_id: A,
      verse_id: 'JHN.3.16',
      verse_reference: 'John 3:16',
      verse_text: 'For God so loved the world',
      saved_at: new Date(1000).toISOString(),
    },
  ]);
  await setSaved(john, false, A, server.deps);
  expect(server.state.rows).toEqual([]);
});

it("brings a guest's verses to the account on signing in, and the account's to the phone", async () => {
  const server = newServer();
  await setSaved(psalm, true, A, server.deps);
  await clearPhone(); // a new phone
  await setSaved(john, true, null, server.deps);
  await sync(A, server.deps);
  expect(onPhone()).toEqual([psalm, john]);
  expect(server.ids(A)).toEqual(['JHN.3.16', 'PSA.23.1']);
});

it('keeps every verse when there are more than one page of them', async () => {
  const server = newServer();
  // The first 16 verses of each chapter of Genesis (all have at least that many).
  const many: SavedVerse[] = [];
  for (let chapter = 1; chapter <= 50; chapter++) {
    for (let verse = 1; verse <= 16; verse++) many.push({ ...john, book: 'GEN', chapter, verse, savedAt: many.length });
  }
  expect(many.length).toBeGreaterThan(READ_PAGE);
  await store.update(() => ({ owner: null, items: many, pending: {} }));
  await sync(A, server.deps);
  expect(onPhone()).toHaveLength(many.length);
  expect(server.state.rows).toHaveLength(many.length);
  expect(store.get()!.pending).toEqual({});
});

describe('createLocalStore', () => {
  const list = (v: unknown) => (Array.isArray(v) ? (v as number[]) : []);

  it('never writes over a value it could not read, and works again later', async () => {
    await AsyncStorage.setItem('k', '[1]');
    const local = createLocalStore('k', list);
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('storage'));
    await expect(local.update((v) => [...v, 2])).rejects.toThrow('storage');
    expect(await AsyncStorage.getItem('k')).toBe('[1]');
    await local.update((v) => [...v, 2]);
    expect(await AsyncStorage.getItem('k')).toBe('[1,2]');
  });

  it('tells every screen, and starts empty from damaged data', async () => {
    await AsyncStorage.setItem('bad', '{oops');
    const local = createLocalStore('bad', list);
    const seen = jest.fn();
    const stop = local.subscribe(seen);
    expect(local.get()).toBeNull();
    await local.update((v) => [...v, 7]);
    expect(local.get()).toEqual([7]);
    expect(seen).toHaveBeenCalledTimes(2);
    stop();
    await local.update(() => []);
    expect(seen).toHaveBeenCalledTimes(2);
  });
});
