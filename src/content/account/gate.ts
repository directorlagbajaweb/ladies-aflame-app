/*
 * Which part of the app to show: the root layout's guards follow this. Pure,
 * tested (gate.test.ts).
 *
 *   onboarding  the slides and Light your flame, until they are done
 *   account     Sign up (with Log in and Maybe later), when signed out and
 *               "Maybe later" wasn't chosen
 *   welcome     "Welcome, Grace", once, straight after signing up
 *   recovery    the new password, after a password reset code signed in
 *   app         the tabs: signed in, or "Maybe later"
 */
import type { Href } from 'expo-router';

export type Section = 'onboarding' | 'account' | 'welcome' | 'recovery' | 'app';

export type GateInput = {
  onboarded: boolean;
  signedIn: boolean;
  /** "Maybe later" was chosen. */
  guest: boolean;
  /** Just signed up in this session: show Welcome before Home. */
  welcomePending: boolean;
  /** Signed in with a password reset code: the new password comes first. */
  recoveryPending?: boolean;
};

export function routeFor({ onboarded, signedIn, guest, welcomePending, recoveryPending = false }: GateInput): Section {
  if (!onboarded) return 'onboarding';
  if (signedIn) return recoveryPending ? 'recovery' : welcomePending ? 'welcome' : 'app';
  return guest ? 'app' : 'account';
}

/** Where each section starts: a guard that fails sends people here. */
export const SECTION_HOME: Record<Section, Href> = {
  onboarding: '/onboarding',
  account: '/sign-up',
  welcome: '/welcome',
  recovery: '/new-password',
  app: '/',
};

/**
 * Where a section starts this time. When the account section should open on
 * Log in rather than Sign up (signed out without asking, because the session
 * couldn't be refreshed, or a password reset given up), pass preferLogIn.
 */
export function sectionHome(section: Section, preferLogIn = false): Href {
  if (section === 'account' && preferLogIn) return '/log-in';
  return SECTION_HOME[section];
}

export type ProfileAction =
  | { kind: 'none' }
  | { kind: 'save'; firstName: string }
  | { kind: 'missing' };

/**
 * After signing in: the profile row's name, if one was found (undefined while
 * not looked up yet), and the name given at sign-up (from the form, or kept
 * with the account). A missing profile is created once from the sign-up name.
 */
export function profileAction(
  profileName: string | null | undefined,
  signUpName: unknown,
  clean: (raw: string) => { ok: true; value: string } | { ok: false; error: string }
): ProfileAction {
  if (profileName === undefined) return { kind: 'none' };
  if (profileName) return { kind: 'none' };
  if (typeof signUpName === 'string') {
    const checked = clean(signUpName);
    if (checked.ok) return { kind: 'save', firstName: checked.value };
  }
  return { kind: 'missing' };
}
