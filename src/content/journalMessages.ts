// Wording for the Journal list's states. Pure, so it can be tested.

export const countLabel = (readable: number) =>
  readable === 0 ? 'No reflections yet' : readable === 1 ? '1 reflection' : `${readable} reflections`;

export const LOADING_LABEL = 'Loading...';

/**
 * Whether to show the count line. Hidden when entries exist but none can be
 * read, so "No reflections yet" never sits beside "Your entries couldn't be
 * opened". Otherwise it shows, counting readable entries.
 */
export const showCountLine = (readable: number, unreadable: number) =>
  !(readable === 0 && unreadable > 0);

export const LOAD_ERROR = {
  title: "Couldn't load your journal",
  body: 'Please try again.',
  button: 'Try again',
};

// The saved list itself is damaged (not the same as an unreadable entry).
export const CORRUPT_LIST = {
  title: "Your journal couldn't be read",
  body:
    'Your entries are still stored on this phone, but the list is damaged. ' +
    "You can try again, or start a new journal. Your earlier entries won't be shown.",
  retry: 'Try again',
  startNew: 'Start a new journal',
};

export const START_NEW = {
  confirmTitle: 'Start a new journal?',
  confirmBody:
    "Your earlier entries won't be shown. They stay stored on this phone but can't be opened in the app.",
  cancel: 'Cancel',
  confirm: 'Start new',
  failed: "Couldn't start a new journal. Please try again.",
};

export const DELETE_UNREADABLE = {
  button: 'Delete unreadable entries',
  confirmTitle: 'Delete these entries?',
  confirmBody: "They can't be opened or recovered.",
  cancel: 'Cancel',
  confirm: 'Delete',
  failed: "Couldn't delete right now. Please try again.",
};

/** The card shown when some stored entries can't be opened; null when all can. */
export function unreadableNotice(
  unreadable: number,
  readable: number
): { title: string; body: string } | null {
  if (unreadable <= 0) return null;
  if (readable === 0) {
    return {
      title: "Your entries couldn't be opened",
      body: 'This can happen after a phone is restored from a backup. They are still stored on this phone.',
    };
  }
  return {
    title: unreadable === 1 ? "1 entry couldn't be opened" : `${unreadable} entries couldn't be opened`,
    body: 'This can happen after a phone is restored from a backup. Your other entries are shown below.',
  };
}
