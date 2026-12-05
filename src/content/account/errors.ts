/*
 * What the app says when Supabase refuses something. Pure, so every case is
 * tested (errors.test.ts). Reads only the error's name, code, status and
 * message; never logs or shows anything the person typed.
 */

export type AuthProblemKind =
  | 'offline'
  | 'notConfigured'
  | 'alreadyRegistered'
  | 'wrongCode'
  | 'expiredCode'
  | 'tooManyAttempts'
  | 'waitToResend'
  | 'tooManyEmails'
  | 'weakPassword'
  | 'invalidEmail'
  | 'emailNotAllowed'
  | 'signupClosed'
  | 'wrongCredentials'
  | 'emailNotConfirmed'
  | 'samePassword'
  | 'resetExpired'
  | 'deleteFailed'
  | 'deleteUnavailable'
  | 'logInAgain'
  | 'unknown';

export type AuthProblem = {
  kind: AuthProblemKind;
  message: string;
  /** A button next to the message. */
  action?: 'logIn' | 'resend' | 'startOver';
  /** For waitToResend: how long until a new code can be sent. */
  waitSeconds?: number;
};

/** Seconds a code stays valid (Supabase: Email OTP Expiration). */
export const CODE_LIFETIME_SECONDS = 600;

type Context = {
  /** When the current code was sent (ms), to tell an expired code from a wrong one. */
  codeSentAt?: number | null;
  now?: number;
};

const read = (error: unknown) => {
  const e = (error ?? {}) as { name?: unknown; code?: unknown; status?: unknown; message?: unknown };
  return {
    name: typeof e.name === 'string' ? e.name : '',
    code: typeof e.code === 'string' ? e.code : '',
    status: typeof e.status === 'number' ? e.status : undefined,
    message: typeof e.message === 'string' ? e.message : '',
  };
};

export const PROBLEMS = {
  offline: "You're offline. Connect to the internet and try again.",
  notConfigured: "Accounts aren't available in this version of the app.",
  alreadyRegistered: 'That email is already registered. Log in instead.',
  wrongCode: "That code isn't right. Check it and try again.",
  expiredCode: 'That code has expired. Send a new code.',
  tooManyAttempts: 'Too many tries. Please wait a few minutes, then try again.',
  tooManyEmails: 'Too many emails were sent. Please try again later.',
  weakPassword: 'Please choose a stronger password, with at least 8 characters.',
  invalidEmail: "That doesn't look like an email address.",
  emailNotAllowed: "We can't send email to that address yet.",
  signupClosed: 'New accounts are closed right now. Please try again later.',
  wrongCredentials: "That email or password isn't right.",
  emailNotConfirmed: "Please confirm your email first. We've sent you a new code.",
  samePassword: 'Please choose a password different from your old one.',
  resetExpired: 'This password reset has expired. Please ask for a new code.',
  unknown: 'Something went wrong. Please try again.',
} as const;

export const waitMessage = (seconds: number) =>
  `Please wait ${seconds} ${seconds === 1 ? 'second' : 'seconds'} before asking for another code.`;

export function isOfflineError(error: unknown): boolean {
  const { name, status, message } = read(error);
  if (name === 'AuthRetryableFetchError' && (status === 0 || status === undefined)) return true;
  return /network request failed|failed to fetch|network ?error|load failed/i.test(message);
}

export function mapAuthError(error: unknown, context: Context = {}): AuthProblem {
  if (isOfflineError(error)) return { kind: 'offline', message: PROBLEMS.offline };
  const { name, code, status, message } = read(error);

  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
    case 'identity_already_exists':
      return { kind: 'alreadyRegistered', message: PROBLEMS.alreadyRegistered, action: 'logIn' };
    case 'otp_expired': {
      // Supabase gives the same answer for a wrong code and an expired one.
      const now = context.now ?? Date.now();
      const sent = context.codeSentAt;
      if (sent != null && now - sent > CODE_LIFETIME_SECONDS * 1000) {
        return { kind: 'expiredCode', message: PROBLEMS.expiredCode, action: 'resend' };
      }
      return { kind: 'wrongCode', message: PROBLEMS.wrongCode };
    }
    case 'over_email_send_rate_limit': {
      const seconds = Number(/after (\d+) seconds?/i.exec(message)?.[1]);
      if (seconds > 0) {
        return { kind: 'waitToResend', message: waitMessage(seconds), waitSeconds: seconds };
      }
      return { kind: 'tooManyEmails', message: PROBLEMS.tooManyEmails };
    }
    case 'over_request_rate_limit':
      return { kind: 'tooManyAttempts', message: PROBLEMS.tooManyAttempts };
    case 'weak_password':
      return { kind: 'weakPassword', message: PROBLEMS.weakPassword };
    case 'email_address_invalid':
      return { kind: 'invalidEmail', message: PROBLEMS.invalidEmail };
    case 'email_address_not_authorized':
      return { kind: 'emailNotAllowed', message: PROBLEMS.emailNotAllowed };
    case 'signup_disabled':
    case 'email_provider_disabled':
      return { kind: 'signupClosed', message: PROBLEMS.signupClosed };
    case 'invalid_credentials':
      return { kind: 'wrongCredentials', message: PROBLEMS.wrongCredentials };
    case 'email_not_confirmed':
      return { kind: 'emailNotConfirmed', message: PROBLEMS.emailNotConfirmed };
    case 'same_password':
      return { kind: 'samePassword', message: PROBLEMS.samePassword };
    // Setting the new password without the code's session (it ran out, or
    // the app was closed in between).
    case 'session_not_found':
    case 'session_expired':
    case 'reauthentication_needed':
      return { kind: 'resetExpired', message: PROBLEMS.resetExpired, action: 'startOver' };
  }
  if (name === 'AuthSessionMissingError') {
    return { kind: 'resetExpired', message: PROBLEMS.resetExpired, action: 'startOver' };
  }
  // Older servers: no code, only the message.
  if (/invalid login credentials/i.test(message)) {
    return { kind: 'wrongCredentials', message: PROBLEMS.wrongCredentials };
  }

  if (name === 'AuthWeakPasswordError') return { kind: 'weakPassword', message: PROBLEMS.weakPassword };
  // A short "wait N seconds" with no code (older servers).
  const seconds = Number(/after (\d+) seconds?/i.exec(message)?.[1]);
  if (seconds > 0) return { kind: 'waitToResend', message: waitMessage(seconds), waitSeconds: seconds };
  if (status === 429) return { kind: 'tooManyAttempts', message: PROBLEMS.tooManyAttempts };
  return { kind: 'unknown', message: PROBLEMS.unknown };
}

/**
 * With "Confirm email" on, signing up with an email that already has an
 * account returns a user with no identities (so nobody can find out which
 * emails are registered) instead of an error.
 */
export function isAlreadyRegistered(user: unknown): boolean {
  const identities = (user as { identities?: unknown } | null | undefined)?.identities;
  return Array.isArray(identities) && identities.length === 0;
}

/** What Forgot password always says once a request went out. */
export const RESET_SENT = "If there's an account for that email, we've sent a code.";

export type ResetRequestResult = { sent: true } | { sent: false; problem: AuthProblem };

/**
 * After asking for a password reset code. It never reveals whether an
 * account exists: anything that isn't "offline" or "wait" counts as sent,
 * with the same words either way.
 */
export function resetRequestResult(error: unknown): ResetRequestResult {
  if (!error) return { sent: true };
  const problem = mapAuthError(error);
  if (problem.kind === 'offline' || problem.kind === 'waitToResend' || problem.kind === 'tooManyEmails' || problem.kind === 'tooManyAttempts' || problem.kind === 'notConfigured') {
    return { sent: false, problem };
  }
  return { sent: true };
}

/** On Log in after the session couldn't be refreshed (a reset on another phone, say). */
export const SIGNED_OUT_ELSEWHERE = "You've been signed out. Please log in again.";

/** On Home after a new password is saved. */
export const PASSWORD_CHANGED = 'Password changed. Other phones have been signed out.';
