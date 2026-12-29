import type { Devotional } from '@/content/devotionals';

/** What Share sends: "God Is Still Working — Isaiah 43:2 | Ladies Aflame Daily Devotional". */
export function shareMessage({ title, verse }: Pick<Devotional, 'title' | 'verse'>): string {
  return `${title} — ${verse.reference} | Ladies Aflame Daily Devotional`;
}

/** What screen readers hear for the Share button. */
export function shareLabel({ title, verse }: Pick<Devotional, 'title' | 'verse'>): string {
  return `Share ${title}, ${verse.reference}`;
}
