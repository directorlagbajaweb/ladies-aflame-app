import AsyncStorage from '@react-native-async-storage/async-storage';

import { addDays, loadDoneDays, MAX_STORED_DAYS, STREAK_KEY } from './streak';
import {
  actionOnSignIn,
  clearPhoneStreak,
  countTodayAndSync,
  forgetStreakSession,
  loadOwner,
  loadQueue,
  mergeDays,
  STREAK_OWNER_KEY,
  STREAK_QUEUE_KEY,
  streakBeforeLogOut,
  syncStreak,
  uploadable,
  type SyncDeps,
} from './streakSync';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
// The real client isn't needed: every test passes its own fake one.
jest.mock('@/services/supabase', () => ({ supabase: null }));

const A = 'user-a';
const B = 'user-b';
const NOW = new Date(2027, 0, 10, 9); // Sunday 10 January 2027
const TODAY = '2027-01-10';

/**
 * A pretend Supabase: one set of days per account, as the table holds them,
 * and whoever is signed in. `offline` makes every call fail.
 */
function fakeServer() {
  const days: Record<string, Set<string>> = {};
  const state = {
    user: A as string,
    offline: false,
    /** Uploads that never answer (a very slow network). */
    hang: false,
    preview: null as number | null,
    upserts: [] as { rows: Record<string, unknown>[]; options: unknown }[],
    selects: [] as string[],
  };
  const of = (user: string) => (days[user] ??= new Set());
  const client = {
    from: jest.fn((table: string) => {
      expect(table).toBe('streak_days');
      return {
        select: (columns: string) => {
          state.selects.push(columns);
          return {
            order: () => ({
              limit: async (n: number) =>
                state.offline
                  ? { data: null, error: { message: 'Network request failed' } }
                  : { data: [...of(state.user)].sort().reverse().slice(0, n).map((day) => ({ day })), error: null },
            }),
          };
        },
        upsert: (rows: Record<string, unknown>[], options: unknown) => {
          state.upserts.push({ rows, options });
          if (state.hang) return new Promise(() => {});
          if (state.offline) return Promise.resolve({ error: { message: 'Network request failed' } });
          // The server fills in the account from the session.
          rows.forEach((row) => of(state.user).add(row.day as string));
          return Promise.resolve({ error: null });
        },
      };
    }),
  };
  const deps: SyncDeps = {
    client: client as unknown as SyncDeps['client'],
    previewDay: () => state.preview,
    now: () => NOW,
  };
  return { state, deps, days: (user: string) => [...of(user)].sort(), seed: (user: string, d: string[]) => d.forEach((x) => of(user).add(x)) };
}

const setPhone = (days: string[]) => AsyncStorage.setItem(STREAK_KEY, JSON.stringify(days));
const range = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i));

beforeEach(async () => {
  await AsyncStorage.clear();
  forgetStreakSession();
});

describe('mergeDays', () => {
  it('joins both lists without duplicates, oldest first', () => {
    const { days } = mergeDays(['2027-01-05', '2027-01-03', '2027-01-05'], ['2027-01-04', '2027-01-03']);
    expect(days).toEqual(['2027-01-03', '2027-01-04', '2027-01-05']);
  });

  it('keeps only real dates the table accepts', () => {
    const { days, upload } = mergeDays(
      ['2027-01-05', 'junk', '2027-02-30', 5, null, '2025-12-31', '2027-1-6'],
      ['2026-13-01', '2027-01-04']
    );
    expect(days).toEqual(['2027-01-04', '2027-01-05']);
    expect(upload).toEqual(['2027-01-05']);
  });

  it('uploads only the phone days the account lacks', () => {
    const { upload } = mergeDays(['2027-01-01', '2027-01-02'], ['2027-01-02', '2027-01-03']);
    expect(upload).toEqual(['2027-01-01']);
    expect(mergeDays([], ['2027-01-02']).upload).toEqual([]);
    expect(mergeDays(['2027-01-02'], ['2027-01-02']).upload).toEqual([]);
  });

  it('keeps at most the newest 400 days, and uploads none of the dropped ones', () => {
    const local = range('2026-01-01', 300); // 1 Jan to 27 Oct 2026
    const remote = range('2026-06-01', 300); // 1 Jun 2026 to 27 Mar 2027
    const { days, upload } = mergeDays(local, remote);
    expect(days).toHaveLength(MAX_STORED_DAYS);
    expect(days[days.length - 1]).toBe(addDays('2026-06-01', 299));
    expect(days[0]).toBe(addDays(days[days.length - 1], -399));
    expect(upload.every((d) => days.includes(d) && !remote.includes(d))).toBe(true);
    expect(upload.length).toBeLessThanOrEqual(MAX_STORED_DAYS);
  });
});

describe('actionOnSignIn', () => {
  it('merges guest days and the same account’s days, replaces another account’s', () => {
    expect(actionOnSignIn(null, A)).toBe('merge');
    expect(actionOnSignIn(A, A)).toBe('merge');
    expect(actionOnSignIn(B, A)).toBe('replace');
  });
});

describe('uploadable', () => {
  it('drops days later than tomorrow and keeps at most 400', () => {
    expect(uploadable(['2027-01-09', TODAY, '2027-01-11', '2027-01-12'], TODAY)).toEqual([
      '2027-01-09',
      TODAY,
      '2027-01-11',
    ]);
    expect(uploadable(range('2026-01-01', 450), '2027-06-01')).toHaveLength(400);
  });
});

describe('signing in', () => {
  it('guest days: merged into the account that logs in, and uploaded', async () => {
    const s = fakeServer();
    s.seed(A, ['2027-01-01']);
    await setPhone(['2027-01-08', '2027-01-09']);
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-01', '2027-01-08', '2027-01-09']);
    expect(s.days(A)).toEqual(['2027-01-01', '2027-01-08', '2027-01-09']);
    expect(await loadOwner()).toBe(A);
    expect(await loadQueue()).toBeNull();
  });

  it('guest days: uploaded to a brand-new account after sign-up', async () => {
    const s = fakeServer();
    await setPhone(['2027-01-09']);
    await syncStreak(A, s.deps);
    expect(s.days(A)).toEqual(['2027-01-09']);
    expect(await loadOwner()).toBe(A);
  });

  it('this account’s days + the same account logs in: merged with days from another phone', async () => {
    const s = fakeServer();
    await AsyncStorage.setItem(STREAK_OWNER_KEY, A);
    await setPhone(['2027-01-05', '2027-01-06']);
    s.seed(A, ['2027-01-05', '2027-01-07']);
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-05', '2027-01-06', '2027-01-07']);
    expect(s.days(A)).toEqual(['2027-01-05', '2027-01-06', '2027-01-07']);
    // Only the missing day was sent.
    expect(s.state.upserts.map((u) => u.rows)).toEqual([[{ day: '2027-01-06' }]]);
  });

  it('another account’s days + a different account logs in: replaced, never mixed', async () => {
    const s = fakeServer();
    await AsyncStorage.setItem(STREAK_OWNER_KEY, B);
    await setPhone(['2027-01-01', '2027-01-02']);
    await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: B, days: ['2027-01-02'] }));
    s.seed(A, ['2027-01-09']);
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-09']);
    expect(s.days(A)).toEqual(['2027-01-09']);
    expect(s.state.upserts).toEqual([]);
    expect(await loadOwner()).toBe(A);
    // B's queued day is dropped, not sent as A's.
    expect(await loadQueue()).toBeNull();
  });

  it('replacing keeps this account’s own day that was counted before the replace', async () => {
    const s = fakeServer();
    await AsyncStorage.setItem(STREAK_OWNER_KEY, B);
    await setPhone(['2027-01-01', TODAY]);
    await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: A, days: [TODAY] }));
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual([TODAY]);
    expect(s.days(A)).toEqual([TODAY]);
  });

  it('sends at most 400 days per upload', async () => {
    const s = fakeServer();
    await setPhone(range('2026-01-01', 400));
    s.seed(A, range('2026-12-01', 20));
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toHaveLength(400);
    for (const { rows } of s.state.upserts) expect(rows.length).toBeLessThanOrEqual(400);
  });

  it('offline at sign-in: nothing on the phone changes, and the next sync merges', async () => {
    const s = fakeServer();
    await AsyncStorage.setItem(STREAK_OWNER_KEY, B);
    await setPhone(['2027-01-01']);
    s.seed(A, ['2027-01-09']);
    s.state.offline = true;
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-01']);
    expect(await loadOwner()).toBe(B);

    // Home comes into view, back online.
    s.state.offline = false;
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-09']);
    expect(await loadOwner()).toBe(A);
  });

  it('merges once per sign-in; after that only queued days are sent', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    await syncStreak(A, s.deps);
    await syncStreak(A, s.deps);
    expect(s.state.selects).toHaveLength(1);
    expect(s.state.upserts).toHaveLength(0);
  });

  it('reads and sends nothing but dates', async () => {
    const s = fakeServer();
    await setPhone(['2027-01-08', '2027-01-09']);
    await syncStreak(A, s.deps);
    await countTodayAndSync(null, A, s.deps);
    expect(s.state.selects.every((c) => c === 'day')).toBe(true);
    expect(s.state.upserts.length).toBeGreaterThan(0);
    for (const { rows, options } of s.state.upserts) {
      for (const row of rows) expect(Object.keys(row)).toEqual(['day']);
      expect(options).toEqual({ onConflict: 'user_id,day', ignoreDuplicates: true });
    }
  });
});

describe('the upload queue', () => {
  it('a failed sign-in upload is queued, then sent on the next sync', async () => {
    const s = fakeServer();
    await setPhone(['2027-01-08']);
    // The days can be read but the upload fails.
    const deps: SyncDeps = { ...s.deps };
    let failUpload = true;
    const realFrom = (s.deps.client as unknown as { from: (t: string) => Record<string, unknown> }).from;
    deps.client = {
      from: (t: string) => {
        const q = realFrom(t);
        return failUpload ? { ...q, upsert: async () => ({ error: { message: 'Network request failed' } }) } : q;
      },
    } as unknown as SyncDeps['client'];
    await syncStreak(A, deps);
    expect(await loadDoneDays()).toEqual(['2027-01-08']);
    expect(await loadOwner()).toBe(A);
    expect(await loadQueue()).toEqual({ user: A, days: ['2027-01-08'] });

    failUpload = false;
    await syncStreak(A, deps); // Home or the foreground
    expect(s.days(A)).toEqual(['2027-01-08']);
    expect(await loadQueue()).toBeNull();
  });

  it('counting a day signed in sends it straight away', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    expect(await countTodayAndSync(null, A, s.deps)).toBe(true);
    expect(await loadDoneDays()).toEqual([TODAY]);
    expect(s.days(A)).toEqual([TODAY]);
    expect(s.state.upserts.at(-1)?.rows).toEqual([{ day: TODAY }]);
  });

  it('counting the same day again sends nothing more', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    await countTodayAndSync(null, A, s.deps);
    await countTodayAndSync(null, A, s.deps);
    expect(s.state.upserts).toHaveLength(1);
  });

  it('offline when counting: the day is queued and sent when Home or the foreground retries', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    s.state.offline = true;
    await countTodayAndSync(null, A, s.deps);
    expect(await loadDoneDays()).toEqual([TODAY]);
    expect(await loadQueue()).toEqual({ user: A, days: [TODAY] });

    await syncStreak(A, s.deps); // still offline: stays queued
    expect(await loadQueue()).toEqual({ user: A, days: [TODAY] });

    s.state.offline = false;
    await syncStreak(A, s.deps);
    expect(s.days(A)).toEqual([TODAY]);
    expect(await loadQueue()).toBeNull();
  });

  it('a guest counting a day sends nothing', async () => {
    const s = fakeServer();
    expect(await countTodayAndSync(null, null, s.deps)).toBe(true);
    expect(await loadDoneDays()).toEqual([TODAY]);
    expect(s.deps.client!.from).not.toHaveBeenCalled();
    expect(await loadQueue()).toBeNull();
  });

  it('another account’s queue is never sent', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: B, days: ['2027-01-03'] }));
    await syncStreak(A, s.deps);
    expect(s.state.upserts).toEqual([]);
  });
});

describe('development preview day', () => {
  it('counting while a preview day is active writes and sends nothing', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    s.state.preview = 13;
    expect(await countTodayAndSync(13, A, s.deps)).toBe(false);
    expect(await loadDoneDays()).toEqual([]);
    expect(s.state.upserts).toEqual([]);
  });

  it('no upload at all while a preview day is active: days wait in the queue', async () => {
    const s = fakeServer();
    s.state.preview = 5;
    await setPhone(['2027-01-08']);
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-08']);
    expect(s.state.upserts).toEqual([]);
    expect(await loadQueue()).toEqual({ user: A, days: ['2027-01-08'] });
    await syncStreak(A, s.deps);
    expect(s.state.upserts).toEqual([]);

    s.state.preview = null;
    await syncStreak(A, s.deps);
    expect(s.days(A)).toEqual(['2027-01-08']);
  });
});

describe('log out', () => {
  it('sends queued days first, then keeps the phone’s days marked as this account’s', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    s.state.offline = true;
    await countTodayAndSync(null, A, s.deps);
    s.state.offline = false;
    await streakBeforeLogOut(A, s.deps);
    expect(s.days(A)).toEqual([TODAY]);
    expect(await loadQueue()).toBeNull();
    expect(await loadDoneDays()).toEqual([TODAY]);
    expect(await loadOwner()).toBe(A);
  });

  it('offline: doesn’t hold up logging out, and keeps the days queued', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    s.state.offline = true;
    await countTodayAndSync(null, A, s.deps);
    await streakBeforeLogOut(A, s.deps);
    expect(await loadQueue()).toEqual({ user: A, days: [TODAY] });
    expect(await loadDoneDays()).toEqual([TODAY]);
  });

  it('a network that never answers: gives up after the wait', async () => {
    const s = fakeServer();
    await syncStreak(A, s.deps);
    await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: A, days: [TODAY] }));
    s.state.hang = true;
    const deps = { ...s.deps, timeoutMs: 300 };
    const started = Date.now();
    await streakBeforeLogOut(A, deps, 50);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(await loadOwner()).toBe(A);
    // The unanswered request times out and counts as failed: the day stays
    // queued, and the next sync isn't held up.
    s.state.hang = false;
    await syncStreak(A, deps);
    expect(s.days(A)).toEqual([TODAY]);
    expect(await loadQueue()).toBeNull();
  });

  it('after log out the same person merges and anyone else replaces', async () => {
    const s = fakeServer();
    await setPhone(['2027-01-08']);
    await syncStreak(A, s.deps);
    await streakBeforeLogOut(A, s.deps);

    // A logs back in, with a day from another phone.
    s.seed(A, ['2027-01-09']);
    await syncStreak(A, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-08', '2027-01-09']);
    await streakBeforeLogOut(A, s.deps);

    // B logs in on the same phone.
    s.state.user = B;
    s.seed(B, ['2027-01-02']);
    await syncStreak(B, s.deps);
    expect(await loadDoneDays()).toEqual(['2027-01-02']);
    expect(s.days(B)).toEqual(['2027-01-02']);
    expect(s.days(A)).toEqual(['2027-01-08', '2027-01-09']);
  });

  it('guest days that never reached the account are marked as its days', async () => {
    const s = fakeServer();
    await setPhone(['2027-01-08']);
    s.state.offline = true;
    await syncStreak(A, s.deps);
    expect(await loadOwner()).toBeNull();
    await streakBeforeLogOut(A, s.deps);
    expect(await loadOwner()).toBe(A);
  });

  it('days still another account’s (this sign-in never synced) stay that account’s', async () => {
    const s = fakeServer();
    await AsyncStorage.setItem(STREAK_OWNER_KEY, B);
    await setPhone(['2027-01-08']);
    s.state.offline = true;
    await syncStreak(A, s.deps);
    await streakBeforeLogOut(A, s.deps);
    expect(await loadOwner()).toBe(B);
  });
});

describe('clearPhoneStreak (after Delete account)', () => {
  it('clears the days, the owner and the queue, and nothing else', async () => {
    await setPhone(['2027-01-08', TODAY]);
    await AsyncStorage.setItem(STREAK_OWNER_KEY, A);
    await AsyncStorage.setItem(STREAK_QUEUE_KEY, JSON.stringify({ user: A, days: [TODAY] }));
    await AsyncStorage.setItem('ladiesaflame.journal', 'ciphertext');
    await AsyncStorage.setItem('ladiesaflame.reminder', '{"on":true}');
    await clearPhoneStreak();
    expect(await loadDoneDays()).toEqual([]);
    expect(await loadOwner()).toBeNull();
    expect(await loadQueue()).toBeNull();
    expect(await AsyncStorage.getItem('ladiesaflame.journal')).toBe('ciphertext');
    expect(await AsyncStorage.getItem('ladiesaflame.reminder')).toBe('{"on":true}');
  });

  it('a sync that was under way when the account was deleted writes nothing afterwards', async () => {
    const s = fakeServer();
    s.seed(A, ['2027-01-09']);
    const sync = syncStreak(A, s.deps);
    await clearPhoneStreak();
    await sync;
    expect(await loadDoneDays()).toEqual([]);
    expect(await loadOwner()).toBeNull();
  });
});
