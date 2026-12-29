import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEVOTIONALS } from '@/content/devotionals';
import { fakeSavedServer } from '@/testing/fakeSavedServer';

import { savedDevotionals, toSaved } from './savedDevotionals';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/services/supabase', () => ({ supabase: null }));

const A = 'user-a';
const B = 'user-b';
const item = (day: number) => toSaved(DEVOTIONALS[day - 1], '2027-01-05', day * 1000);

const { store, parse, adopt, sync, setSaved, clearPhone } = savedDevotionals;
const newServer = () => fakeSavedServer('saved_devotionals', 'day');
const phoneDays = () => store.get()!.items.map((i) => i.day);
const pending = () => store.get()!.pending;

beforeEach(() => clearPhone());

describe('toSaved', () => {
  it('keeps the title, reference, text and date', () => {
    expect(toSaved(DEVOTIONALS[0], '2027-01-01', 5)).toEqual({
      day: 1,
      title: 'God Is Still Working',
      reference: 'Isaiah 43:2',
      text: DEVOTIONALS[0].verse.text,
      date: '2027-01-01',
      savedAt: 5,
    });
  });

  it('dates Day 1 as 1 January 2027 when it shows before launch', () => {
    expect(toSaved(DEVOTIONALS[0], '2026-12-29', 5).date).toBe('2027-01-01');
  });
});

it('reads back only well-formed saves', () => {
  const good = item(3);
  const state = parse({
    owner: 5,
    items: [good, good, null, { ...good, day: 400 }, { ...good, day: 4, date: 'soon' }],
    pending: { 3: 'save', 4: 'other' },
  });
  expect(state).toEqual({ owner: null, items: [good], pending: { 3: 'save' } });
  expect(parse(null)).toEqual({ owner: null, items: [], pending: {} });
});

describe('a guest', () => {
  it('saves and removes on the phone only', async () => {
    const server = newServer();
    await setSaved(item(1), true, null, server.deps);
    await setSaved(item(2), true, null, server.deps);
    await setSaved(item(1), false, null, server.deps);
    expect(phoneDays()).toEqual([2]);
    expect(server.state.rows).toEqual([]);
    expect(JSON.parse((await AsyncStorage.getItem('ladiesaflame.savedDevotionals'))!).items).toHaveLength(1);
  });

  it('brings their saves to the account on signing in, joined with what it had', async () => {
    const server = newServer();
    await setSaved(item(5), true, A, server.deps);
    await clearPhone(); // a new phone
    await setSaved(item(2), true, null, server.deps);
    await sync(A, server.deps);
    expect(phoneDays()).toEqual([5, 2]);
    expect(server.ids(A)).toEqual([2, 5]);
  });
});

describe('signed in', () => {
  it('saves to and removes from the account', async () => {
    const server = newServer();
    await setSaved(item(1), true, A, server.deps);
    expect(server.state.rows[0]).toEqual({
      user_id: A,
      day: 1,
      title: 'God Is Still Working',
      verse_reference: 'Isaiah 43:2',
      verse_text: DEVOTIONALS[0].verse.text,
      devotional_date: '2027-01-05',
      saved_at: new Date(1000).toISOString(),
    });
    await setSaved(item(1), false, A, server.deps);
    expect(server.state.rows).toEqual([]);
    expect(pending()).toEqual({});
  });

  it('offline, keeps changes and sends them later; a removed save never comes back', async () => {
    const server = newServer();
    await setSaved(item(1), true, A, server.deps);
    server.state.offline = true;
    await setSaved(item(1), false, A, server.deps);
    await setSaved(item(2), true, A, server.deps);
    await sync(A, server.deps);
    expect(phoneDays()).toEqual([2]);
    expect(pending()).toEqual({ 1: 'remove', 2: 'save' });
    server.state.offline = false;
    await sync(A, server.deps);
    expect(phoneDays()).toEqual([2]);
    expect(server.ids(A)).toEqual([2]);
    expect(pending()).toEqual({});
  });

  it('picks up changes made on another phone', async () => {
    const server = newServer();
    await setSaved(item(1), true, A, server.deps);
    await setSaved(item(2), true, A, server.deps);
    server.state.rows = server.state.rows.filter((r) => r.day !== 1);
    await sync(A, server.deps);
    expect(phoneDays()).toEqual([2]);
  });

  it('a second tap while the first is being sent wins', async () => {
    const server = newServer();
    const on = setSaved(item(1), true, A, server.deps);
    let off: Promise<void> | null = null;
    server.state.beforeAnswer = async () => {
      off ??= setSaved(item(1), false, A, server.deps);
      await Promise.resolve();
    };
    await on;
    await off;
    expect(phoneDays()).toEqual([]);
    expect(server.ids(A)).toEqual([]);
    expect(pending()).toEqual({});
  });

  it("never mixes two people's saves", async () => {
    const server = newServer();
    await setSaved(item(1), true, A, server.deps);
    await sync(B, server.deps);
    expect(phoneDays()).toEqual([]);
    expect(server.ids(A)).toEqual([1]);
    expect(server.ids(B)).toEqual([]);
    expect(adopt({ owner: A, items: [item(1)], pending: { 1: 'save' } }, B)).toEqual({ owner: B, items: [], pending: {} });
  });

  it('a sync under way when the account is deleted writes nothing back', async () => {
    const server = newServer();
    await setSaved(item(1), true, A, server.deps);
    server.state.beforeAnswer = async () => {
      server.state.beforeAnswer = async () => {};
      await clearPhone();
    };
    await sync(A, server.deps);
    expect(store.get()).toEqual({ owner: null, items: [], pending: {} });
  });
});
