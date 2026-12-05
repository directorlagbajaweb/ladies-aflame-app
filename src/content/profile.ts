/*
 * The person's name on Home and Profile. Accounts don't exist yet, so the
 * name is always null for now; these handle both cases.
 */

/** The first word of a name, or null when there is no name. */
export function firstName(name: string | null | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0];
  return first ? first : null;
}

/** The avatar's letter: the first character of the name, upper-cased. Null without a name. */
export function initialFor(name: string | null | undefined): string | null {
  const first = firstName(name);
  // Array.from keeps a character made of two UTF-16 units (an emoji, say) whole.
  return first ? Array.from(first)[0].toLocaleUpperCase() : null;
}

/** "Welcome back, Grace" or, without a name, "Welcome back". */
export function greetingFor(name: string | null | undefined): string {
  const first = firstName(name);
  return first ? `Welcome back, ${first}` : 'Welcome back';
}
