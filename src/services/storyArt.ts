import type { ImageSource } from 'expo-image';

import { supabasePublic } from '@/services/supabase';

/*
 * Story pictures live in the private `story-art` bucket; its read rule only
 * lets anyone (guests too) fetch a released story's pictures and the next
 * story's cover. expo-image fetches them from Storage's authenticated address
 * with the public key in the headers, as supabase-js does, and keeps them in
 * its disk cache under a stable key, so they show offline after the first time.
 *
 * The key holds the story's version: when a story is changed (its SQL is run
 * again) phones fetch its pictures again. It never holds the project address
 * or the key, so it stays the same whatever they are.
 */

export type ArtSource = { source: ImageSource; cachePolicy: 'disk' | 'memory' };

/** Storage's address for an object in the private bucket (each path part encoded). */
export function storyArtUrl(baseUrl: string, slug: string, file: string): string {
  return `${baseUrl}/storage/v1/object/authenticated/story-art/${encodeURIComponent(slug)}/${encodeURIComponent(file)}`;
}

export function storyArtCacheKey(slug: string, file: string, version: number): string {
  return `story-art/${slug}/${file}@v${version}`;
}

/**
 * A released story's picture, kept on disk. Null without Supabase settings.
 */
export function storyArt(slug: string, file: string, version: number): ArtSource | null {
  if (!supabasePublic) return null;
  return {
    source: {
      uri: storyArtUrl(supabasePublic.url, slug, file),
      headers: { apikey: supabasePublic.key, Authorization: `Bearer ${supabasePublic.key}` },
      cacheKey: storyArtCacheKey(slug, file, version),
    },
    cachePolicy: 'disk',
  };
}

/**
 * The next story's cover, for the locked card: kept in memory only, never on
 * disk, because nothing of an unreleased story is saved on the phone.
 */
export function teaserArt(slug: string): ArtSource | null {
  if (!supabasePublic) return null;
  return {
    source: {
      uri: storyArtUrl(supabasePublic.url, slug, 'cover.jpg'),
      headers: { apikey: supabasePublic.key, Authorization: `Bearer ${supabasePublic.key}` },
      cacheKey: `story-art/${slug}/cover.jpg@next`,
    },
    cachePolicy: 'memory',
  };
}
