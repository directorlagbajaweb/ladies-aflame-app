import { dateKeyToUtc } from './schedule';
import { mergeCounts, type ReactionCounts } from './reactions';
import type { Story, StoryPassage, StoryRef, StorySummary, StoryTeaser } from './types';

// Turns rows from Supabase (snake_case) and values read back from the phone's
// cache into the app's types. Anything malformed is dropped rather than
// shown half-broken.

type Row = Record<string, unknown>;

const isRow = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0;

function instant(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v !== 'string') return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}

function dateKey(v: unknown): string | null {
  return typeof v === 'string' && dateKeyToUtc(v) !== null ? v : null;
}

export function parseRef(v: unknown): StoryRef | null {
  if (!isRow(v)) return null;
  const { book, chapter, verse, endVerse, label } = v;
  if (!str(book) || !int(chapter) || !int(verse) || !int(endVerse) || !str(label) || endVerse < verse) return null;
  return { book, chapter, verse, endVerse, label };
}

export function parsePassage(v: unknown): StoryPassage | null {
  if (!isRow(v) || !str(v.key) || !str(v.text)) return null;
  const image = str(v.image) ? v.image : null;
  const alt = str(v.alt) ? v.alt : null;
  return { key: v.key, text: v.text, image, alt };
}

/** A row of the list query (or a cached summary). Accepts snake_case or camelCase. */
export function parseSummary(v: unknown): StorySummary | null {
  if (!isRow(v)) return null;
  const refsRaw = v.refs;
  const refs = Array.isArray(refsRaw) ? refsRaw.map(parseRef) : [];
  const releaseAt = instant(v.release_at ?? v.releaseAt);
  const releaseDate = dateKey(v.release_date ?? v.releaseDate);
  const referenceLabel = v.reference_label ?? v.referenceLabel;
  const coverAlt = v.cover_alt ?? v.coverAlt;
  if (
    !str(v.id) || !str(v.slug) || !str(v.title) || !str(referenceLabel) || !str(coverAlt) ||
    releaseAt === null || releaseDate === null || !int(v.version) ||
    refs.length === 0 || refs.some((r) => r === null)
  ) {
    return null;
  }
  return {
    id: v.id,
    slug: v.slug,
    title: v.title,
    referenceLabel,
    refs: refs as StoryRef[],
    coverAlt,
    releaseDate,
    releaseAt,
    version: v.version,
  };
}

/** A whole story: the summary and at least one passage, none malformed. */
export function parseStory(v: unknown): Story | null {
  const summary = parseSummary(v);
  if (!summary || !isRow(v) || !Array.isArray(v.passages) || v.passages.length === 0) return null;
  const passages = v.passages.map(parsePassage);
  if (passages.some((p) => p === null)) return null;
  return { ...summary, passages: passages as StoryPassage[] };
}

/** A row of next_story() (or the cached teaser): its title and time, nothing else. */
export function parseTeaser(v: unknown): StoryTeaser | null {
  if (!isRow(v)) return null;
  const releaseAt = instant(v.release_at ?? v.releaseAt);
  const releaseDate = dateKey(v.release_date ?? v.releaseDate);
  const coverAlt = v.cover_alt ?? v.coverAlt;
  if (!str(v.slug) || !str(v.title) || !str(coverAlt) || releaseAt === null || releaseDate === null) return null;
  // Only these five fields, whatever else came with it.
  return { slug: v.slug, title: v.title, coverAlt, releaseDate, releaseAt };
}

/** The saved list on the phone. */
export type StoriesIndex = {
  /** When the list last came from Supabase. */
  refreshedAt: number;
  stories: StorySummary[];
  next: StoryTeaser | null;
  /** The version of each story whose text is saved on the phone. */
  saved: Record<string, number>;
  /** Reaction counts by slug, from story_stats (missing: none yet, or not loaded). */
  counts: Record<string, ReactionCounts>;
};

export function parseIndex(v: unknown): StoriesIndex | null {
  if (!isRow(v) || typeof v.refreshedAt !== 'number' || !Array.isArray(v.stories)) return null;
  const stories = v.stories.map(parseSummary).filter((s): s is StorySummary => s !== null);
  const next = v.next == null ? null : parseTeaser(v.next);
  const saved: Record<string, number> = {};
  if (isRow(v.saved)) {
    for (const [slug, version] of Object.entries(v.saved)) if (int(version)) saved[slug] = version;
  }
  const counts: Record<string, ReactionCounts> = {};
  if (isRow(v.counts)) {
    for (const [slug, c] of Object.entries(v.counts)) if (isRow(c)) counts[slug] = mergeCounts(c);
  }
  return { refreshedAt: v.refreshedAt, stories, next, saved, counts };
}
