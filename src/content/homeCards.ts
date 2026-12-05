import { formatDayMonth } from '@/utils/date';

/*
 * The text of Home's "Your journal" card. Pure, so it can be tested. It is
 * built from the newest entry's date alone: no entry text ever reaches it.
 */

/**
 * `lastEntry`: the newest entry's time, null for none, undefined while it is
 * being read, or 'web', where the journal can't be used.
 */
export function journalCardText(
  lastEntry: number | null | undefined | 'web',
  now: number = Date.now()
): { title: string; line?: string } {
  if (lastEntry === 'web') return { title: 'Your journal', line: 'Your journal is in the app' };
  if (lastEntry === undefined) return { title: 'Your journal' };
  if (lastEntry === null) return { title: 'Your journal', line: 'No entries yet' };
  return { title: 'Last entry', line: formatDayMonth(lastEntry, now) };
}
