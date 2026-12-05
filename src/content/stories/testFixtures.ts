// Test data for the stories tests only (never imported by the app).
import type { StorySummary } from './types';

export function summary(slug: string, releaseAt: number, version = 1): StorySummary {
  return {
    id: `id-${slug}`,
    slug,
    title: slug,
    referenceLabel: 'Luke 15',
    refs: [{ book: 'LUK', chapter: 15, verse: 1, endVerse: 7, label: 'Luke 15' }],
    coverAlt: 'A cover.',
    releaseDate: new Date(releaseAt).toISOString().slice(0, 10),
    releaseAt,
    version,
  };
}
