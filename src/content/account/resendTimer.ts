/*
 * "Resend code" waits this long after each code. 60 seconds is Supabase's
 * gap between two emails to one address; lower it to 30 once custom SMTP lets
 * the gap be changed (supabase/SETUP.md, 6.5). Pure, tested.
 */
export const RESEND_GAP_SECONDS = 60;

/** Whole seconds until another code can be sent; 0 when it can. */
export function resendSecondsLeft(sentAt: number | null, now: number, gap = RESEND_GAP_SECONDS): number {
  if (sentAt === null) return 0;
  return Math.max(0, Math.ceil((sentAt + gap * 1000 - now) / 1000));
}

/** "0:42" */
export const formatCountdown = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The button's text: "Resend code (0:42)", or "Resend code" once it can be used. */
export const resendLabel = (secondsLeft: number) =>
  secondsLeft > 0 ? `Resend code (${formatCountdown(secondsLeft)})` : 'Resend code';

/** What screen readers hear while it waits. */
export const resendAccessibilityLabel = (secondsLeft: number) =>
  secondsLeft > 0
    ? `Resend code, available in ${secondsLeft} ${secondsLeft === 1 ? 'second' : 'seconds'}`
    : 'Resend code';
