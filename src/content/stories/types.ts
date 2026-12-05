// The shapes of a Bible story, as the app keeps them. They mirror the
// `stories` table (supabase/migrations/0006_stories.sql) in camelCase.

/** A passage of the Bible the story retells; the final card's "Read <label>". */
export type StoryRef = {
  /** The book's code in the app's Bible (GEN, RUT, LUK, …). */
  book: string;
  chapter: number;
  verse: number;
  endVerse: number;
  label: string;
};

/** One card of the reader. At most one passage of a story has an image. */
export type StoryPassage = {
  key: string;
  /** One paragraph; KJV quotes are in *asterisks*. */
  text: string;
  /** The file name in the story's folder of the story-art bucket, e.g. "p5.jpg". */
  image: string | null;
  alt: string | null;
};

/** A released story for the list: everything but its passages. */
export type StorySummary = {
  id: string;
  slug: string;
  title: string;
  referenceLabel: string;
  refs: StoryRef[];
  coverAlt: string;
  /** The Lagos date shown on the card, "YYYY-MM-DD". */
  releaseDate: string;
  /** When it unlocked, in milliseconds since 1970 (UTC). */
  releaseAt: number;
  /** Raised every time the story is changed, so phones download it again. */
  version: number;
};

/** A released story with its text, for the reader. */
export type Story = StorySummary & { passages: StoryPassage[] };

/**
 * The next story, for the locked card. Only what next_story() returns: never
 * its passages, and never a reference.
 */
export type StoryTeaser = {
  slug: string;
  title: string;
  coverAlt: string;
  releaseDate: string;
  releaseAt: number;
};
