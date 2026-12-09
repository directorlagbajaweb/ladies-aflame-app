/*
 * Log in's note while password reset is off (PASSWORD_RESET_ENABLED in
 * src/content/features.ts): people email the ministry instead.
 */

export const CONTACT_EMAIL = 'ladiesaflame.app@gmail.com';

/** "Forgot your password? Email ladiesaflame.app@gmail.com and we'll help you." */
export const PASSWORD_HELP = {
  before: 'Forgot your password?',
  link: `Email ${CONTACT_EMAIL}`,
  after: "and we'll help you.",
} as const;

export const PASSWORD_HELP_TEXT = `${PASSWORD_HELP.before} ${PASSWORD_HELP.link} ${PASSWORD_HELP.after}`;

/** Opens the mail app with the address and a subject filled in. */
export const PASSWORD_HELP_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Ladies Aflame: help with my password'
)}`;
