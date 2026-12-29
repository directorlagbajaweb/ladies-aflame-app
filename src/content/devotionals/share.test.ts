import { DEVOTIONALS } from '@/content/devotionals';

import { shareLabel, shareMessage } from './share';

describe('sharing a devotional', () => {
  it('shares the title, the reference and the app name', () => {
    expect(shareMessage(DEVOTIONALS[0])).toBe(
      'God Is Still Working — Isaiah 43:2 | Ladies Aflame Daily Devotional'
    );
  });

  it('is one line with a title and a reference for every day', () => {
    for (const d of DEVOTIONALS) {
      expect(shareMessage(d)).toMatch(/^\S.* — \S.* \| Ladies Aflame Daily Devotional$/);
    }
  });

  it('says what is shared to screen readers', () => {
    expect(shareLabel(DEVOTIONALS[0])).toBe('Share God Is Still Working, Isaiah 43:2');
  });
});
