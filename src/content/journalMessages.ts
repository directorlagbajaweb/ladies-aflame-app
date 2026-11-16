// Wording for the Journal list's states. Pure, so it can be tested.

export const countLabel = (readable: number) =>
  readable === 0 ? 'No reflections yet' : readable === 1 ? '1 reflection' : `${readable} reflections`;

export const LOADING_LABEL = 'Loading...';

export const LOAD_ERROR = {
  title: "Couldn't load your journal",
  body: 'Please try again.',
  button: 'Try again',
};

export const DELETE_UNREADABLE = {
  button: 'Delete unreadable entries',
  confirmTitle: 'Delete these entries?',
  confirmBody: "They can't be opened or recovered.",
  cancel: 'Cancel',
  confirm: 'Delete',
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
