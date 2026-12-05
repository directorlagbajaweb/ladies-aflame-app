import { storyArtCacheKey, storyArtUrl } from '@/services/storyArt';

jest.mock('@/services/supabase', () => ({ supabasePublic: null }));

describe('storyArt', () => {
  it('uses Storage’s authenticated address for the private bucket', () => {
    expect(storyArtUrl('https://x.supabase.co', 'test-lost-sheep', 'p5.jpg')).toBe(
      'https://x.supabase.co/storage/v1/object/authenticated/story-art/test-lost-sheep/p5.jpg'
    );
  });

  it('keys the cache by story, file and version only', () => {
    expect(storyArtCacheKey('test-lost-sheep', 'cover.jpg', 3)).toBe('story-art/test-lost-sheep/cover.jpg@v3');
  });
});
