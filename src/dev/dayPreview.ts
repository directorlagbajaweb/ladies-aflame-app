/*
 * TEMP DEV: remove before release (see RELEASE-CHECKLIST.md).
 *
 * The day chosen with About > "Preview a day", held in memory only: never
 * saved, gone when the app restarts. useToday shows this day's devotional
 * instead of today's. The date, the streak and everything saved keep using
 * the real date. In release builds __DEV__ is false, so there is never a
 * preview day.
 */

let previewDay: number | null = null;
const listeners = new Set<() => void>();

/** The day being previewed, or null for today's. */
export function getPreviewDay(): number | null {
  return __DEV__ ? previewDay : null;
}

/** Day 1 to 365 to preview it; null to go back to today's day. */
export function setPreviewDay(day: number | null): void {
  if (!__DEV__) return;
  previewDay = day;
  listeners.forEach((listener) => listener());
}

export function subscribePreviewDay(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
