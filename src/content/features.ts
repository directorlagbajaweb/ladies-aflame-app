/*
 * Features switched off for the first store release. Each is one setting:
 * set it to true to bring the feature back, with nothing else to change
 * (RELEASE-CHECKLIST.md says when).
 */

/**
 * The day's prayer audio. Off while audio is shelved: no Listen button on
 * Home, no player on Prayer, and the Prayer screen opens Read instead.
 * On, the Listen button shows for each day that has audio, and opens Prayer
 * with its player.
 */
export const AUDIO_ENABLED = false;

/**
 * Forgot password with an emailed code. Off until the ministry's email domain
 * sends the code emails (Supabase's built-in email only reaches the project
 * team): Log in shows an email-us note instead, and the reset screens go back
 * to Log in. On, Log in shows "Forgot password?" again.
 */
export const PASSWORD_RESET_ENABLED = false;

/** Home's Listen button: only with audio on and only for a day that has audio. */
export function showListen(hasAudio: boolean, enabled: boolean = AUDIO_ENABLED): boolean {
  return enabled && hasAudio;
}
