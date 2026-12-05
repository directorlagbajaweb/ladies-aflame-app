import { parseStory, parseSummary, parseTeaser } from '@/content/stories/parse';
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

function client() {
  if (!supabase) throw new StoriesUnavailableError();
  return supabase;
}

/** Every released story, without passages, newest first. */
export async function fetchReleased(): Promise<StorySummary[]> {
  const { data, error } = await client()
    .from('stories')
    .select(SUMMARY_COLUMNS)
    .order('release_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(parseSummary).filter((s): s is StorySummary => s !== null);
}

/** Released stories with their passages, by slug (those the phone needs). */
export async function fetchStories(slugs: readonly string[]): Promise<Story[]> {
  if (slugs.length === 0) return [];
  const { data, error } = await client().from('stories').select(STORY_COLUMNS).in('slug', [...slugs]);
  if (error) throw error;
  return (data ?? []).map(parseStory).filter((s): s is Story => s !== null);
}

/** One released story with its passages; null if it isn't released (or doesn't exist). */
export async function fetchStory(slug: string): Promise<Story | null> {
  const { data, error } = await client().from('stories').select(STORY_COLUMNS).eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data ? parseStory(data) : null;
}

/** The next story's title and unlock time, for the locked card; null if none is scheduled. */
export async function fetchNext(): Promise<StoryTeaser | null> {
  const { data, error } = await client().rpc('next_story');
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row ? parseTeaser(row) : null;
}
