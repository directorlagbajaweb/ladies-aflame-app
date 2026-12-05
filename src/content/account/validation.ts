/*
 * Sign-up and log-in field checks. Pure, so they are tested
 * (validation.test.ts). Messages are shown under the field.
 */

export type Check = { ok: true; value: string } | { ok: false; error: string };

export const NAME_MAX = 40;
export const PASSWORD_MIN = 8;
// Supabase (bcrypt) ignores anything past 72 bytes, so longer is refused.
export const PASSWORD_MAX = 72;
export const EMAIL_MAX = 254;
export const CODE_LENGTH = 6;

// Letters from any language, combining accents, spaces, hyphens, apostrophes
// (straight and curly) and full stops ("St. Clair"). It must contain a letter.
const NAME_ALLOWED = /^[\p{L}\p{M}' ’.-]+$/u;
const HAS_LETTER = /\p{L}/u;

/** The name as it is saved: trimmed, with single spaces. */
export const cleanName = (raw: string) => raw.trim().replace(/\s+/g, ' ');

export function checkName(raw: string): Check {
  const value = cleanName(raw);
  if (!value) return { ok: false, error: 'Please enter your first name.' };
  if (!NAME_ALLOWED.test(value) || !HAS_LETTER.test(value)) {
    return { ok: false, error: 'Use letters only. Spaces, hyphens and apostrophes are fine.' };
  }
  if (Array.from(value).length > NAME_MAX) {
    return { ok: false, error: `Please keep it to ${NAME_MAX} characters.` };
  }
  return { ok: true, value };
}

/** The email as it is sent: trimmed and lower-case. */
export const cleanEmail = (raw: string) => raw.trim().toLowerCase();

const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

export function checkEmail(raw: string): Check {
  const value = cleanEmail(raw);
  if (!value) return { ok: false, error: 'Please enter your email.' };
  if (value.length > EMAIL_MAX || !EMAIL_SHAPE.test(value)) {
    return { ok: false, error: "That doesn't look like an email address." };
  }
  return { ok: true, value };
}

/** Passwords are never trimmed: spaces count. */
export function checkPassword(raw: string): Check {
  if (!raw) return { ok: false, error: 'Please choose a password.' };
  if (Array.from(raw).length < PASSWORD_MIN) {
    return { ok: false, error: `Use at least ${PASSWORD_MIN} characters.` };
  }
  if (new TextEncoder().encode(raw).length > PASSWORD_MAX) {
    return { ok: false, error: 'That password is too long. Please use a shorter one.' };
  }
  return { ok: true, value: raw };
}

export const PASSWORDS_DIFFER = "The passwords don't match.";

/**
 * The new password and its repeat. The repeat is only judged once the first
 * one is acceptable, so one problem shows at a time.
 */
export function checkNewPassword(password: string, confirm: string): { password: Check; confirm: Check } {
  const first = checkPassword(password);
  if (!first.ok) return { password: first, confirm: { ok: false, error: 'Please choose a password first.' } };
  if (!confirm) return { password: first, confirm: { ok: false, error: 'Please type the password again.' } };
  if (confirm !== password) return { password: first, confirm: { ok: false, error: PASSWORDS_DIFFER } };
  return { password: first, confirm: { ok: true, value: confirm } };
}

/** Digits only, at most six: what the code boxes show, from typing or a paste. */
export const cleanCode = (raw: string) => raw.replace(/\D/g, '').slice(0, CODE_LENGTH);

export const isCompleteCode = (code: string) => /^\d{6}$/.test(code);

/**
 * An email address as shown in a sentence, with invisible break points after
 * the @ and before each dot, so a long address wraps at large text instead of
 * running out of its card. Only for showing: never sent or stored.
 */
export const breakableEmail = (email: string) => email.replace(/@/g, '@\u200B').replace(/\./g, '\u200B.');

/**
 * What a field shows. "invalid" only once the person has left the field or
 * tried to submit, so nobody is told off while still typing.
 */
export type FieldState = 'empty' | 'focused' | 'valid' | 'invalid';

export function fieldState(opts: {
  value: string;
  focused: boolean;
  /** Left the field at least once, or pressed the button. */
  touched: boolean;
  check: Check;
}): FieldState {
  if (opts.touched && !opts.check.ok && !opts.focused) return 'invalid';
  if (opts.focused) return 'focused';
  if (!opts.value) return 'empty';
  return opts.check.ok ? 'valid' : opts.touched ? 'invalid' : 'empty';
}
