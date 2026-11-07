import type { IconName } from '@/components/Icon';

export type DevotionalTag = {
  label: string;
  icon?: IconName;
};

export type DevotionalDay = {
  day: number;
  date: string;
  badge: string;
  // Shown as the Prayer screen title; also the first Home tag.
  theme: string;
  verse: string;
  reference: string;
  tags: DevotionalTag[];
  // Length of the day's prayer audio, m:ss. Also shown as a Home tag.
  audioDuration: string;
  declaration: string;
};

// Fixed Day 1 devotional shown on Home and Prayer until real content arrives.
export const DAY_1: DevotionalDay = {
  day: 1,
  date: 'Friday, 1 January 2027',
  badge: 'Day 1 of 365',
  theme: 'New beginnings',
  verse: 'Though thy beginning was small, yet thy latter end should greatly increase.',
  reference: 'Job 8:7 KJV',
  tags: [
    { label: 'New beginnings' },
    { label: 'Genesis 1–2' },
    { label: '1:24', icon: 'headphones' },
  ],
  audioDuration: '1:24',
  declaration:
    "I may start small, but I am destined for greatness. God is unfolding His increase in every area of my life. My future holds abundance, expansion, and divine elevation. My end shall be far better than my beginning. In Jesus' name, Amen.",
};
