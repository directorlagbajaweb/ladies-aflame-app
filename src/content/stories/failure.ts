// Why a stories request failed. Only a request that never reached Supabase
// (no connection, a timeout) is "offline"; anything Supabase answered with an
// error (401, 403, 404, a permission or schema error) is "server", so the app
// never blames the connection for a problem on the server.

export type FailureKind = 'offline' | 'server';

/** supabase-js reports a request that never got an answer with status 0 and no code. */
export function failureKind(status: number | undefined): FailureKind {
  return !status ? 'offline' : 'server';
}

/** For development logs: the status, Postgres code and message (never the key or the address). */
export function failureSummary(f: { status?: number; code?: string; message?: string }): string {
  return [f.status ? `HTTP ${f.status}` : 'no response', f.code, f.message].filter(Boolean).join(' · ');
}
