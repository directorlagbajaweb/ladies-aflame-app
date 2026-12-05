import { failureKind, failureSummary, type FailureKind } from '@/content/stories/failure';
import { parseStory, parseSummary, parseTeaser } from '@/content/stories/parse';
import { mergeCounts, REACTION_KINDS, type ReactionCounts, type ReactionKind } from '@/content/stories/reactions';
import type { Story, StorySummary, StoryTeaser } from '@/content/stories/types';
import { supabase } from '@/services/supabase';

/*
 * Bible stories from Supabase, read with the public key (guests too). The
 * rules in supabase/migrations/0006_stories.sql do the hiding: the table only
 * returns released, published stories, and next_story() only the next one's
 * title, cover description and time. Nothing here writes.
 */

const SUMMARY_COLUMNS = 'id, slug, title, reference_label, refs, cover_alt, release_date, release_at, version';
const STORY_COLUMNS = `${SUMMARY_COLUMNS}, passages`;

export class StoriesUnavailableError extends Error {
  constructor() {
    super('Supabase is not configured');
  }
}

/**
 * A request that failed: `kind` says whether it never got an answer (offline)
 * or Supabase answered with an error (server: 401, 403, 404, permission or
 * schema errors). Holds no key and no address.
 */
export class StoriesRequestError extends Error {
  readonly kind: FailureKind;
  readonly status: number;
  readonly code: string;

  constructor(what: string, result: { status?: number; error: { code?: string; message?: string } }) {
    const status = result.status ?? 0;
    super(`${what}: ${failureSummary({ status, code: result.error.code, message: result.error.message })}`);
    this.name = 'StoriesRequestError';
    this.kind = failureKind(status);
    this.status = status;
    this.code = result.error.code ?? '';
    // Development only: the real reason, so a server problem isn't mistaken
    // for a bad connection.
    if (__DEV__) console.warn(`Stories: ${this.message}`);
  }
}

/** How a thrown error should be shown: offline, or a problem on the server. */
export function errorKind(e: unknown): FailureKind {
  return e instanceof StoriesRequestError ? e.kind : 'server';
}

function client() {
  if (!supabase) throw new StoriesUnavailableError();
  return supabase;
}

/** Every released story, without passages, newest first. */
export async function fetchReleased(): Promise<StorySummary[]> {
  const { data, error, status } = await client()
    .from('stories')
    .select(SUMMARY_COLUMNS)
    .order('release_at', { ascending: false });
  if (error) throw new StoriesRequestError('list', { status, error });
  return (data ?? []).map(parseSummary).filter((s): s is StorySummary => s !== null);
}

/** Released stories with their passages, by slug (those the phone needs). */
export async function fetchStories(slugs: readonly string[]): Promise<Story[]> {
  if (slugs.length === 0) return [];
  const { data, error, status } = await client().from('stories').select(STORY_COLUMNS).in('slug', [...slugs]);
  if (error) throw new StoriesRequestError('stories', { status, error });
  return (data ?? []).map(parseStory).filter((s): s is Story => s !== null);
}

/** One released story with its passages; null if it isn't released (or doesn't exist). */
export async function fetchStory(slug: string): Promise<Story | null> {
  const { data, error, status } = await client().from('stories').select(STORY_COLUMNS).eq('slug', slug).maybeSingle();
  if (error) throw new StoriesRequestError('story', { status, error });
  return data ? parseStory(data) : null;
}

/** The next story's title and unlock time, for the locked card; null if none is scheduled. */
export async function fetchNext(): Promise<StoryTeaser | null> {
  const { data, error, status } = await client().rpc('next_story');
  if (error) throw new StoriesRequestError('next_story', { status, error });
  const row = Array.isArray(data) ? data[0] : data;
  return row ? parseTeaser(row) : null;
}

// --- Reactions (supabase/migrations/0007_story_reactions.sql) ---------------

/** Reaction counts of every released story, by story id ("Read counts of released stories"). */
export async function fetchStats(): Promise<Record<string, ReactionCounts>> {
  const { data, error, status } = await client().from('story_stats').select('story_id, hearts, prayers, flames');
  if (error) throw new StoriesRequestError('story_stats', { status, error });
  const out: Record<string, ReactionCounts> = {};
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    if (typeof row.story_id === 'string') out[row.story_id] = mergeCounts(row);
  }
  return out;
}

/** One story's counts (zero when nobody has reacted yet: it has no row). */
export async function fetchStoryStats(storyId: string): Promise<ReactionCounts> {
  const { data, error, status } = await client()
    .from('story_stats')
    .select('hearts, prayers, flames')
    .eq('story_id', storyId)
    .maybeSingle();
  if (error) throw new StoriesRequestError('story_stats', { status, error });
  return mergeCounts(data);
}

/** The signed-in person's own reactions, by story id ("Read own reactions"). */
export async function fetchMyReactions(): Promise<Record<string, ReactionKind[]>> {
  const { data, error, status } = await client().from('story_reactions').select('story_id, kind');
  if (error) throw new StoriesRequestError('story_reactions', { status, error });
  const out: Record<string, ReactionKind[]> = {};
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    if (typeof row.story_id !== 'string' || !REACTION_KINDS.includes(row.kind as ReactionKind)) continue;
    (out[row.story_id] ??= []).push(row.kind as ReactionKind);
  }
  return out;
}

/** Sets one reaction on or off (safe to repeat) and returns the story's counts. Signed in only. */
export async function setReaction(storyId: string, kind: ReactionKind, on: boolean): Promise<ReactionCounts> {
  const { data, error, status } = await client().rpc('set_reaction', { p_story: storyId, p_kind: kind, p_on: on });
  if (error) throw new StoriesRequestError('set_reaction', { status, error });
  return mergeCounts(Array.isArray(data) ? data[0] : data);
}
