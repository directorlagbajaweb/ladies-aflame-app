// Reactions on Bible stories: a heart, praying hands and a flame, one of each
// per person per story (supabase/migrations/0007_story_reactions.sql). Only
// counts are public. Tapping changes the count at once; set_reaction() then
// confirms with the real counts, or the change is undone.

export type ReactionKind = 'heart' | 'pray' | 'flame';

export type ReactionCounts = { hearts: number; prayers: number; flames: number };

/** Which reactions this person has given on one story. */
export type MyReactions = Readonly<Record<ReactionKind, boolean>>;

export type ReactionState = { counts: ReactionCounts; mine: MyReactions };

export const REACTION_KINDS: readonly ReactionKind[] = ['heart', 'pray', 'flame'];

export const REACTION_LABELS: Record<ReactionKind, string> = {
  heart: 'Heart',
  pray: 'Praying hands',
  flame: 'Flame',
};

const COUNT_KEY: Record<ReactionKind, keyof ReactionCounts> = { heart: 'hearts', pray: 'prayers', flame: 'flames' };

export const NO_COUNTS: ReactionCounts = { hearts: 0, prayers: 0, flames: 0 };
export const NONE_MINE: MyReactions = { heart: false, pray: false, flame: false };

export const REACTION_SAVE_FAILED = 'Couldn’t save your reaction. Please try again.';
export const GUEST_PROMPT_MESSAGE = 'Create a free account to react to stories.';

export const countOf = (counts: ReactionCounts, kind: ReactionKind) => counts[COUNT_KEY[kind]];

const clean = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);

function withCount(counts: ReactionCounts, kind: ReactionKind, delta: number): ReactionCounts {
  const key = COUNT_KEY[kind];
  return { ...counts, [key]: Math.max(0, counts[key] + delta) };
}

/**
 * Tapping a reaction: on if it was off, off if it was on, with the count
 * moved by one at once (never below zero). `on` is what to send.
 */
export function toggleReaction(state: ReactionState, kind: ReactionKind): ReactionState & { on: boolean } {
  const on = !state.mine[kind];
  return { counts: withCount(state.counts, kind, on ? 1 : -1), mine: { ...state.mine, [kind]: on }, on };
}

/**
 * The save failed: undo that one change, leaving any other reaction changed
 * meanwhile as it is.
 */
export function undoReaction(state: ReactionState, kind: ReactionKind, on: boolean): ReactionState {
  return { counts: withCount(state.counts, kind, on ? -1 : 1), mine: { ...state.mine, [kind]: !on } };
}

/**
 * The save worked: the server's counts replace the local ones, and this
 * reaction is as sent. Another reaction still being saved keeps its local
 * change (the server's count doesn't include it yet).
 */
export function confirmReaction(
  state: ReactionState,
  kind: ReactionKind,
  on: boolean,
  server: ReactionCounts,
  pending: readonly ReactionKind[] = []
): ReactionState {
  let counts = mergeCounts(server);
  for (const other of pending) {
    if (other === kind) continue;
    const key = COUNT_KEY[other];
    counts = { ...counts, [key]: Math.max(counts[key], state.counts[key]) };
  }
  return { counts, mine: { ...state.mine, [kind]: on } };
}

/** Counts from the server (or the cache): whole numbers, never below zero. */
export function mergeCounts(raw: unknown): ReactionCounts {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return { hearts: clean(r.hearts), prayers: clean(r.prayers), flames: clean(r.flames) };
}

/** My reactions from story_reactions rows ({ kind }) for one story. */
export function mineFromKinds(kinds: readonly unknown[]): MyReactions {
  return {
    heart: kinds.includes('heart'),
    pray: kinds.includes('pray'),
    flame: kinds.includes('flame'),
  };
}

export const kindsFromMine = (mine: MyReactions): ReactionKind[] => REACTION_KINDS.filter((k) => mine[k]);

/**
 * What a tap does: react (signed in), prompt (a guest: invite them to make an
 * account), or nothing (accounts unavailable in this build: counts only).
 */
export type ReactionDecision = 'react' | 'prompt' | 'none';

export function reactionDecision(opts: { configured: boolean; signedIn: boolean }): ReactionDecision {
  if (!opts.configured) return 'none';
  return opts.signedIn ? 'react' : 'prompt';
}

/** A pill for screen readers: "Heart, 12. Selected". */
export function reactionA11yLabel(kind: ReactionKind, count: number, selected: boolean): string {
  return `${REACTION_LABELS[kind]}, ${count}. ${selected ? 'Selected' : 'Not selected'}`;
}

/** The list card's small totals: only the reactions above zero, in order. */
export function visibleTotals(counts: ReactionCounts): { kind: ReactionKind; count: number }[] {
  return REACTION_KINDS.map((kind) => ({ kind, count: countOf(counts, kind) })).filter((t) => t.count > 0);
}

const PLURAL: Record<ReactionKind, [string, string]> = {
  heart: ['heart', 'hearts'],
  pray: ['praying hands', 'praying hands'],
  flame: ['flame', 'flames'],
};

/** The totals for a card's screen-reader label: "12 hearts, 1 flame" (empty when none). */
export function totalsA11y(counts: ReactionCounts): string {
  return visibleTotals(counts)
    .map(({ kind, count }) => `${count} ${PLURAL[kind][count === 1 ? 0 : 1]}`)
    .join(', ');
}
