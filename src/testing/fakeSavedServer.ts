import type { SavedDeps } from '@/services/savedSync';

type Row = Record<string, unknown> & { user_id: string };

/** A pretend Supabase table of saves; `offline` makes every call fail. */
export function fakeSavedServer(tableName: string, idColumn: string) {
  const state = { rows: [] as Row[], offline: false, calls: 0, beforeAnswer: async () => {} };
  const answer = async (work: () => unknown) => {
    state.calls += 1;
    await state.beforeAnswer();
    return state.offline ? { data: null, error: { message: 'offline' } } : { data: work() ?? null, error: null };
  };
  const ofUser = (user: string) => state.rows.filter((r) => r.user_id === user);
  const client = {
    from: (table: string) => {
      expect(table).toBe(tableName);
      return {
        select: () => ({
          eq: (_: string, user: string) => ({
            order: () => ({ range: (from: number, to: number) => answer(() => ofUser(user).slice(from, to + 1)) }),
          }),
        }),
        upsert: (rows: Row[]) =>
          answer(() => {
            const key = (r: Row) => `${r.user_id} ${r[idColumn]}`;
            const have = new Set(state.rows.map(key));
            state.rows.push(...rows.filter((r) => !have.has(key(r))));
          }),
        delete: () => ({
          eq: (_: string, user: string) => ({
            in: (column: string, ids: string[]) =>
              answer(() => {
                expect(column).toBe(idColumn);
                state.rows = state.rows.filter((r) => !(r.user_id === user && ids.includes(String(r[idColumn]))));
              }),
          }),
        }),
      };
    },
  };
  return {
    state,
    deps: { client, timeoutMs: 500 } as unknown as SavedDeps,
    ids: (user: string) => ofUser(user).map((r) => r[idColumn]).sort(),
  };
}
