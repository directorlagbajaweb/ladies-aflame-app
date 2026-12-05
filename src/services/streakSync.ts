import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { getPreviewDay } from '@/dev/dayPreview';
import { supabase } from '@/services/supabase';
import {
  addDays,
  clearDoneDays,
  countToday,
  isDateKey,
  loadDoneDays,
  MAX_STORED_DAYS,
  toDateKey,
  updateDoneDays,
  type DateKey,
} from '@/services/streak';

/*
 * Streak sync: copies the counted days to the signed-in account's
 * streak_days table (supabase/migrations/0003_streak_days.sql), so the streak
 * follows the person to a new phone.
 *
 * - Only dates ("YYYY-MM-DD") are sent: never journal text, never anything
 *   else. The server fills in the account from the session. At most 400 days
 *   per upload. Inserts only (the table allows no update or delete).
 * - The phone remembers whose days it holds (STREAK_OWNER_KEY; none = guest
 *   days). On sign-in, guest days and this account's own days are merged with
 *   the account's; another account's days are replaced, so two people's days
 *   never mix.
 * - An upload that fails (offline) is queued and tried again when Home comes
 *   into view or the app returns to the foreground.
 * - Nothing is uploaded while a development preview day is active.
 *
 * Nothing here is logged. The pure parts (mergeDays, actionOnSignIn) are
 * tested in streakSync.test.ts.
 */

export const STREAK_OWNER_KEY = 'ladiesaflame.streak.owner';
export const STREAK_QUEUE_KEY = 'ladiesaflame.streak.queue';
/** The table refuses earlier days (its check constraint). */
export const FIRST_DAY: DateKey = '2026-01-01';
export const MAX_UPLOAD_DAYS = MAX_STORED_DAYS;
/** How long Log out waits for queued days before signing out anyway. */
export const LOG_OUT_UPLOAD_WAIT_MS = 4000;
/** A request with no answer by then counts as failed, so later syncs aren't held up. */
export const REQUEST_TIMEOUT_MS = 15000;

// Pure

/** Valid dates from the table's first day on: no duplicates, oldest first. */
export function cleanDays(days: readonly unknown[]): DateKey[] {
  return [...new Set(days.filter(isDateKey).filter((d) => d >= FIRST_DAY))].sort();
}

export type MergeResult = {
  /** What the phone keeps: both lists together, at most the newest 400. */
  days: DateKey[];
  /** The kept days the account doesn't have yet, to upload. */
  upload: DateKey[];
};

export function mergeDays(local: readonly unknown[], remote: readonly unknown[]): MergeResult {
  const onServer = new Set(cleanDays(remote));
  const days = cleanDays([...local, ...remote]).slice(-MAX_STORED_DAYS);
  return { days, upload: days.filter((d) => !onServer.has(d)) };
}

export type SignInAction = 'merge' | 'replace';

/**
 * What happens to the phone's days when `userId` signs in. Guest days (no
 * owner) and this account's own days are merged; another account's days are
 * replaced by this account's.
 */
export function actionOnSignIn(owner: string | null, userId: string): SignInAction {
  return owner === null || owner === userId ? 'merge' : 'replace';
}

/**
 * The days that can be sent: at most the newest 400, and none later than
 * tomorrow (the table refuses those, and one refused day fails the batch).
 */
export function uploadable(days: readonly unknown[], today: DateKey): DateKey[] {
  const tomorrow = addDays(today, 1);
  return cleanDays(days)
    .filter((d) => d <= tomorrow)
    .slice(-MAX_UPLOAD_DAYS);
}

// Phone storage: the owner and the upload queue

type Queue = { user: string; days: DateKey[] };

export async function loadOwner(): Promise<string | null> {
  try {
    const owner = await AsyncStorage.getItem(STREAK_OWNER_KEY);
    return owner || null;
  } catch {
    return null;
  }
}

async function saveOwner(userId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STREAK_OWNER_KEY, userId);
  } catch {
    // Tried again at the next sync.
  }
}

/** Queued days, for one account only: another account's queue is never sent. */
export async function loadQueue(): Promise<Queue | null> {
  try {
    const raw = await AsyncStorage.getItem(STREAK_QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Queue>) : null;
    if (!parsed || typeof parsed.user !== 'string' || !Array.isArray(parsed.days)) return null;
    const days = cleanDays(parsed.days);
    return days.length ? { user: parsed.user, days } : null;
  } catch {
    return null;
  }
}

async function saveQueue(user: string, days: DateKey[]): Promise<void> {
  try {
    if (days.length) await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user, days }));
    else await AsyncStorage.removeItem(STREAK_QUEUE_KEY);
  } catch {
    // Lost from the queue; the next sign-in merge uploads any day still missing.
  }
}

// Server

type StreakClient = Pick<SupabaseClient, 'from'>;

export type SyncDeps = {
  client: StreakClient | null;
  previewDay: () => number | null;
  now: () => Date;
  /** REQUEST_TIMEOUT_MS unless given (tests). */
  timeoutMs?: number;
};

const defaultDeps: SyncDeps = {
  client: supabase,
  previewDay: getPreviewDay,
  now: () => new Date(),
};

/** The answer, or `fallback` if there's none within `ms` or it fails. */
function within<T>(task: PromiseLike<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    Promise.resolve(task).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      }
    );
  });
}

/** The account's days (the newest 400), or null if they couldn't be read. */
async function fetchRemoteDays(client: StreakClient, ms: number): Promise<DateKey[] | null> {
  try {
    const failed = { data: null, error: true };
    const { data, error } = await within<{ data: unknown; error: unknown }>(
      client.from('streak_days').select('day').order('day', { ascending: false }).limit(MAX_STORED_DAYS),
      ms,
      failed
    );
    if (error || !Array.isArray(data)) return null;
    return cleanDays(data.map((row: { day?: unknown }) => row.day));
  } catch {
    return null;
  }
}

/** Inserts the days (dates only). True when they're all on the server. */
async function uploadDays(client: StreakClient, days: DateKey[], today: DateKey, ms: number): Promise<boolean> {
  const rows = uploadable(days, today).map((day) => ({ day }));
  if (!rows.length) return true;
  try {
    const { error } = await within<{ error: unknown }>(
      client.from('streak_days').upsert(rows, { onConflict: 'user_id,day', ignoreDuplicates: true }),
      ms,
      { error: true }
    );
    return !error;
  } catch {
    return false;
  }
}

// Sync. One at a time, so a day is never sent twice at once.

let chain: Promise<unknown> = Promise.resolve();

function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task, task);
  chain = run.catch(() => {});
  return run;
}

// The account merged since it signed in (null: none yet). Set back by
// forgetStreakSession on sign-out, so the next sign-in merges again.
let syncedUser: string | null = null;
// Raised by clearPhoneStreak: a sync that started before must not write after.
let generation = 0;

/** Sends the days, or queues them for `userId` if that fails or a preview day is active. */
async function uploadOrQueue(
  userId: string,
  days: DateKey[],
  deps: SyncDeps,
  queued: DateKey[],
  gen: number
): Promise<void> {
  const all = cleanDays([...queued, ...days]);
  if (!all.length || gen !== generation) return;
  const sent =
    deps.previewDay() === null && !!deps.client && (await uploadDays(deps.client, all, toDateKey(deps.now()), deps.timeoutMs ?? REQUEST_TIMEOUT_MS));
  if (gen !== generation) return;
  await saveQueue(userId, sent ? [] : all);
}

export type SignInSyncResult = 'merged' | 'replaced' | 'failed';

/** The sign-in step: merge or replace the phone's days, then upload what's missing. */
async function syncOnSignIn(userId: string, deps: SyncDeps, gen: number): Promise<SignInSyncResult> {
  if (!deps.client || gen !== generation) return 'failed';
  const remote = await fetchRemoteDays(deps.client, deps.timeoutMs ?? REQUEST_TIMEOUT_MS);
  // Couldn't read the account's days (offline): nothing changes; tried again later.
  if (remote === null || gen !== generation) return 'failed';
  const action = actionOnSignIn(await loadOwner(), userId);
  const queue = await loadQueue();
  // Days this account counted that didn't reach the server yet. Another
  // account's queue is dropped with its days.
  const unsent = queue?.user === userId ? queue.days : [];
  let upload: DateKey[] = [];
  try {
    const saved = await updateDoneDays((local) => {
      if (gen !== generation) return null;
      const merged = mergeDays(action === 'merge' ? [...local, ...unsent] : unsent, remote);
      upload = merged.upload;
      return merged.days;
    });
    if (saved === null) return 'failed';
  } catch {
    return 'failed';
  }
  if (gen !== generation) return 'failed';
  await saveOwner(userId);
  await saveQueue(userId, upload);
  await uploadOrQueue(userId, [], deps, upload, gen);
  return action === 'merge' ? 'merged' : 'replaced';
}

/** Sends the queued days, if they're this account's. */
async function flushQueue(userId: string, deps: SyncDeps, gen: number): Promise<void> {
  const queue = await loadQueue();
  if (!queue || queue.user !== userId) return;
  await uploadOrQueue(userId, [], deps, queue.days, gen);
}

/**
 * Signed in, at launch, when Home comes into view and when the app returns
 * to the foreground: the first time for this sign-in it merges (or
 * replaces); after that it only sends queued days.
 */
export function syncStreak(userId: string, deps: SyncDeps = defaultDeps): Promise<void> {
  // Taken now: a sync asked for before Delete account must not run after it.
  const gen = generation;
  return exclusive(async () => {
    if (syncedUser !== userId) {
      const result = await syncOnSignIn(userId, deps, gen);
      if (result !== 'failed' && gen === generation) syncedUser = userId;
    } else {
      await flushQueue(userId, deps, gen);
    }
  });
}

/**
 * Prayer and Read: counts today (never while a preview day is active), and
 * when signed in sends that day to the account straight away, or queues it.
 */
export async function countTodayAndSync(
  previewDay: number | null,
  userId: string | null,
  deps: SyncDeps = defaultDeps
): Promise<boolean> {
  const gen = generation;
  const now = deps.now();
  const today = toDateKey(now);
  // Already counted and this account's: it was sent or queued then.
  const alreadySent = userId !== null && (await loadOwner()) === userId && (await loadDoneDays()).includes(today);
  const counted = await countToday(previewDay, now);
  if (!counted || !userId || alreadySent) return counted;
  await exclusive(async () => {
    const queue = await loadQueue();
    await uploadOrQueue(userId, [today], deps, queue?.user === userId ? queue.days : [], gen);
  });
  return true;
}

/** Waits for `task`, or `ms`, whichever comes first. */
function withTimeout(task: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    task.finally(() => {
      clearTimeout(timer);
      resolve();
    }).catch(() => {});
  });
}

/**
 * Log out, before signing out: tries to send the queued days (not waiting
 * longer than `waitMs`, so offline never blocks logging out). The phone keeps
 * its days, marked as this account's: the same person logging in again
 * merges, anyone else replaces. Days that still belong to another account
 * (this sign-in never synced) stay that account's.
 */
export async function streakBeforeLogOut(
  userId: string,
  deps: SyncDeps = defaultDeps,
  waitMs: number = LOG_OUT_UPLOAD_WAIT_MS
): Promise<void> {
  const gen = generation;
  await withTimeout(exclusive(() => flushQueue(userId, deps, gen)), waitMs);
  if ((await loadOwner()) === null) await saveOwner(userId);
  forgetStreakSession();
}

/** Signed out (Log out, or the session ended elsewhere): the next sign-in merges again. */
export function forgetStreakSession(): void {
  syncedUser = null;
}

/**
 * After Delete account succeeded on the server: the streak on this phone
 * starts again from zero. Clears the days, the owner and the queue. Never
 * touches the journal, its key or reminders.
 */
export async function clearPhoneStreak(): Promise<void> {
  generation += 1;
  syncedUser = null;
  await Promise.all([
    clearDoneDays().catch(() => {}),
    AsyncStorage.multiRemove([STREAK_OWNER_KEY, STREAK_QUEUE_KEY]).catch(() => {}),
  ]);
}
