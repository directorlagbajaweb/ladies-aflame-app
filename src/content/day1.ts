import type { IconName } from '@/components/Icon';

export type DevotionalTag = {
  label: string;
  icon?: IconName;
};

export type DevotionalDay = {
  badge: string;
  verse: string;
  reference: string;
  tags: DevotionalTag[];
};

// Fixed Day 1 devotional shown on Home until real content arrives.
export const DAY_1: DevotionalDay = {
  badge: 'Day 1 of 365',
  verse: 'Though thy beginning was small, yet thy latter end should greatly increase.',
  reference: 'Job 8:7 KJV',
  tags: [
    { label: 'New beginnings' },
    { label: 'Genesis 1–2', icon: 'book' },
    { label: '1:24', icon: 'headphones' },
  ],
};
