import type { SupabaseClient } from '@supabase/supabase-js';

import { createLocalStore } from '@/services/localStore';
import { LOG_OUT_UPLOAD_WAIT_MS, REQUEST_TIMEOUT_MS, within } from '@/services/streakSync';
import { supabase } from '@/services/supabase';

/*
 * A list of saves (devotionals, Bible verses). Always kept on the phone, so
 * it shows at once and offline; signed in, also in one of the account's
 * tables.
 *
 * - The phone remembers whose saves it holds (`owner`; null = a guest's). On
 *   sign-in a guest's saves join the account's; another account's are
 *   replaced, so two people's never mix (as the streak does).
 * - Each change made for an account waits in `pending` until the server has
 *   it, so a save or a removal made offline is sent later and never undone by
 *   what the server still had.
 */

type Op = 'save' | 'remove';
export type SavedState<T> = {
  owner: string | null;
  /** Newest first. */
  items: T[];
  /** Changes the owner's account doesn't have yet, by id. */
  pending: Record<string, Op>;
};

type Client = Pick<SupabaseClient, 'from'>;
export type SavedDeps = { client: Client | null; timeoutMs?: number };
const defaultDeps: SavedDeps = { client: supabase };

type Row = Record<string, unknown>;

export type SavedConfig<T> = {
  /** Where it's kept on the phone. */
  storageKey: string;
  table: string;
  /** With user_id, the table's primary key. */
  idColumn: string;
  /** The table's columns, without user_id. */
  columns: string;
  id: (item: T) => string;
  /** A well-formed item, or null. Never throws. */
  clean: (value: unknown) => T | null;
  toRow: (item: T) => Row;
  /** Checked with `clean` afterwards. */
  fromRow: (row: Row) => unknown;
};

/** Rows read at once. Supabase answers with at most 1000, whatever is asked for. */
export const READ_PAGE = 500;
/** Changes sent at once: removals travel in the web address, which can't be too long. */
export const SEND_BATCH = 100;

const FAILED = { data: null, error: true } as { data: unknown; error: unknown };

export function createSavedSync<T extends { savedAt: number }>(config: SavedConfig<T>) {
  const { table, idColumn, id } = config;

  // Pure

  function cleanItems(items: unknown): T[] {
    if (!Array.isArray(items)) return [];
    const byId = new Map<string, T>();
    for (const value of items) {
      const item = config.clean(value);
      if (item && !byId.has(id(item))) byId.set(id(item), item);
    }
    return [...byId.values()].sort((a, b) => b.savedAt - a.savedAt);
  }

  function parse(saved: unknown): SavedState<T> {
    const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<SavedState<T>>;
    const pending = s.pending && typeof s.pending === 'object' ? s.pending : {};
    return {
      owner: typeof s.owner === 'string' ? s.owner : null,
      items: cleanItems(s.items),
      pending: Object.fromEntries(Object.entries(pending).filter(([, op]) => op === 'save' || op === 'remove')),
    };
  }

  /** The phone's saves become `userId`'s: a guest's are kept (and sent), another account's dropped. */
  function adopt(state: SavedState<T>, userId: string): SavedState<T> {
    if (state.owner === userId) return state;
    if (state.owner !== null) return { owner: userId, items: [], pending: {} };
    return {
      owner: userId,
      items: state.items,
      pending: Object.fromEntries(state.items.map((i) => [id(i), 'save' as const])),
    };
  }

  function withSaved(state: SavedState<T>, item: T, on: boolean): SavedState<T> {
    const key = id(item);
    if (state.items.some((i) => id(i) === key) === on) return state;
    return {
      owner: state.owner,
      items: on ? [item, ...state.items] : state.items.filter((i) => id(i) !== key),
      // A guest's saves are all sent on sign-in (adopt), so nothing waits.
      pending: state.owner === null ? state.pending : { ...state.pending, [key]: on ? 'save' : 'remove' },
    };
  }

  /** The account's list, with the changes it doesn't have yet on top. */
  function mergeRemote(state: SavedState<T>, remote: T[]): SavedState<T> {
    const waiting = state.items.filter((i) => state.pending[id(i)] === 'save');
    const rest = remote.filter((i) => !state.pending[id(i)]);
    return { ...state, items: cleanItems([...waiting, ...rest]) };
  }

  // Phone

  const store = createLocalStore(config.storageKey, parse);

  // Server

  /** Sends the waiting changes. Each stays waiting unless the server took it. */
  async function push(client: Client, userId: string, ms: number): Promise<void> {
    const { owner, items, pending } = await store.load();
    if (owner !== userId) return;

    /** Sends in batches; false once one fails (the rest would too). */
    const send = async (op: Op, ids: string[], request: (batch: string[]) => PromiseLike<{ error: unknown }>) => {
      for (let i = 0; i < ids.length; i += SEND_BATCH) {
        const batch = new Set(ids.slice(i, i + SEND_BATCH));
        const { error } = await within<{ error: unknown }>(request([...batch]), ms, FAILED);
        if (error) return;
        await store.update((s) =>
          s.owner !== userId
            ? s
            : {
                ...s,
                // Changed again meanwhile: the newer change still waits.
                pending: Object.fromEntries(
                  Object.entries(s.pending).filter(([key, now]) => !(batch.has(key) && now === op))
                ),
              }
        );
      }
    };

    await send(
      'remove',
      Object.keys(pending).filter((key) => pending[key] === 'remove'),
      (batch) => client.from(table).delete().eq('user_id', userId).in(idColumn, batch)
    );
    const saves = new Map(items.filter((i) => pending[id(i)] === 'save').map((i) => [id(i), i]));
    await send('save', [...saves.keys()], (batch) =>
      client.from(table).upsert(
        batch.map((key) => ({ user_id: userId, ...config.toRow(saves.get(key)!) })),
        { onConflict: `user_id,${idColumn}`, ignoreDuplicates: true }
      )
    );
  }

  /** The account's saves, all of them, or null if they couldn't be read. */
  async function fetchRemote(client: Client, userId: string, ms: number): Promise<T[] | null> {
    const rows: Row[] = [];
    for (;;) {
      const { data, error } = await within<{ data: unknown; error: unknown }>(
        client
          .from(table)
          .select(config.columns)
          .eq('user_id', userId)
          .order(idColumn)
          .range(rows.length, rows.length + READ_PAGE - 1),
        ms,
        FAILED
      );
      if (error || !Array.isArray(data)) return null;
      rows.push(...(data as Row[]));
      if (data.length < READ_PAGE) return cleanItems(rows.map(config.fromRow));
    }
  }

  // One sync at a time, so an older answer never lands after a newer one.
  let chain: Promise<unknown> = Promise.resolve();
  function exclusive(task: () => Promise<void>): Promise<void> {
    const run = chain.then(task, task);
    chain = run.catch(() => {});
    return run;
  }
  // Raised by clearPhone: a sync that started before must not write after.
  let generation = 0;

  /** Signed in, at launch and when the app returns to the foreground: sends, then reads. */
  function sync(userId: string, deps: SavedDeps = defaultDeps): Promise<void> {
    const gen = generation;
    return exclusive(async () => {
      const ms = deps.timeoutMs ?? REQUEST_TIMEOUT_MS;
      if (!deps.client || gen !== generation) return;
      await store.update((s) => adopt(s, userId));
      await push(deps.client, userId, ms);
      if (gen !== generation) return;
      const remote = await fetchRemote(deps.client, userId, ms);
      if (remote === null || gen !== generation) return;
      await store.update((s) => (s.owner === userId ? mergeRemote(s, remote) : s));
    });
  }

  /** Sends waiting changes, if there are any (after a tap, and when Home comes into view). */
  function flush(userId: string, deps: SavedDeps = defaultDeps): Promise<void> {
    const gen = generation;
    return exclusive(async () => {
      if (deps.client && gen === generation) {
        await push(deps.client, userId, deps.timeoutMs ?? REQUEST_TIMEOUT_MS);
      }
    });
  }

  /** Save or remove: on the phone at once, then (signed in) on the account. */
  async function setSaved(item: T, on: boolean, userId: string | null, deps: SavedDeps = defaultDeps): Promise<void> {
    await store.update((s) => withSaved(userId ? adopt(s, userId) : s, item, on));
    if (userId) await flush(userId, deps);
  }

  /** Log out: sends waiting changes first, but never holds logging out up for long. */
  function beforeLogOut(userId: string, deps: SavedDeps = defaultDeps): Promise<void> {
    return within(flush(userId, deps), LOG_OUT_UPLOAD_WAIT_MS, undefined);
  }

  /** After Delete account succeeded on the server: none of these saves stay on this phone. */
  async function clearPhone(): Promise<void> {
    generation += 1;
    await store.update(() => ({ owner: null, items: [], pending: {} })).catch(() => {});
  }

  return { store, parse, adopt, sync, flush, setSaved, beforeLogOut, clearPhone };
}
