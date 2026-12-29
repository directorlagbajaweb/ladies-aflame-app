/*
 * Words for saving devotionals and Bible verses, and how much of each list
 * shows before "Show all". Pure, tested (saved.test.ts).
 */

export const SYNC_PROMPT = 'Sign in to sync your saves across devices';
export const SAVED_ANNOUNCEMENT = 'Saved.';
export const UNSAVED_ANNOUNCEMENT = 'Removed from your saves.';
export const NO_SAVED_DEVOTIONALS = 'Tap Save on a devotional to keep it here.';

/** Shown before "Show all", so a long list doesn't push the rest of the tab away. */
export const SAVED_PREVIEW = 3;

/** The save button for screen readers: "Save John 3:16", "Remove John 3:16 from your saves". */
export const saveLabel = (what: string, saved: boolean) =>
  saved ? `Remove ${what} from your saves` : `Save ${what}`;

/** The rows to show, and the link that shows the rest (none when they all fit). */
export function savedPreview<T>(items: readonly T[], expanded: boolean): { shown: readonly T[]; action?: string } {
  if (items.length <= SAVED_PREVIEW) return { shown: items };
  return expanded
    ? { shown: items, action: 'Show less' }
    : { shown: items.slice(0, SAVED_PREVIEW), action: `Show all ${items.length}` };
}
