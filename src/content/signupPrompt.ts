/*
 * The Home banner that invites people who chose "Maybe later" to make an
 * account: "Keep your streak safe on any phone." Pure, tested
 * (signupPrompt.test.ts). The counters are kept on the phone only
 * (services/signupPromptStore.ts).
 *
 * A "showing" starts the first time the banner appears on a day. It stays on
 * Home for the rest of that day until it is closed (or Create account is
 * tapped). Closing counts as shown: it uses up that showing.
 */
import { addDays, isDateKey, type DateKey } from '@/services/streak';

export const SIGNUP_PROMPT_MESSAGE = 'Keep your streak safe on any phone.';

/** Days counted (on different dates) before the banner can first show. */
export const PROMPT_MIN_COUNTED_DAYS = 3;
/** Days from one showing to the next, at least. */
export const PROMPT_GAP_DAYS = 7;
/** Showings in total, at most. */
export const PROMPT_MAX_SHOWINGS = 3;

export type PromptRecord = {
  /** Showings so far. */
  shown: number;
  /** The day of the last showing. */
  lastShown: DateKey | null;
  /** The last showing was closed (or Create account was tapped). */
  closed: boolean;
};

export const NO_PROMPT_RECORD: PromptRecord = { shown: 0, lastShown: null, closed: false };

export type PromptInput = {
  /** Accounts work in this build (Supabase configured). */
  configured: boolean;
  signedIn: boolean;
  /** "Maybe later" was chosen. */
  guest: boolean;
  /** The streak's counted days. */
  countedDays: readonly unknown[];
  record: PromptRecord;
  today: DateKey;
};

/**
 * hide: not now. continue: today's showing, still open. new: a new showing
 * starts (record it with recordShown).
 */
export type PromptDecision = 'hide' | 'continue' | 'new';

/** Different real dates counted, up to today. */
export function countedDayCount(days: readonly unknown[], today: DateKey): number {
  return new Set(days.filter(isDateKey).filter((d) => d <= today)).size;
}

export function promptDecision({ configured, signedIn, guest, countedDays, record, today }: PromptInput): PromptDecision {
  if (!configured || signedIn || !guest) return 'hide';
  if (record.lastShown === today) return record.closed ? 'hide' : 'continue';
  if (record.shown >= PROMPT_MAX_SHOWINGS) return 'hide';
  if (countedDayCount(countedDays, today) < PROMPT_MIN_COUNTED_DAYS) return 'hide';
  // A clock set back puts lastShown in the future: wait for the gap from there.
  if (record.lastShown !== null && today < addDays(record.lastShown, PROMPT_GAP_DAYS)) return 'hide';
  return 'new';
}

export function recordShown(record: PromptRecord, today: DateKey): PromptRecord {
  return { shown: record.shown + 1, lastShown: today, closed: false };
}

/** Closed, or Create account tapped: the showing is over (and still counts). */
export function recordClosed(record: PromptRecord): PromptRecord {
  return { ...record, closed: true };
}

/** A saved record, read back: anything unexpected counts as no record. */
export function parsePromptRecord(value: unknown): PromptRecord {
  if (!value || typeof value !== 'object') return NO_PROMPT_RECORD;
  const v = value as Record<string, unknown>;
  const shown = typeof v.shown === 'number' && Number.isInteger(v.shown) && v.shown >= 0 ? v.shown : 0;
  const lastShown = isDateKey(v.lastShown) ? v.lastShown : null;
  return { shown, lastShown, closed: v.closed === true };
}
