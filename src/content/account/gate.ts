/*
 * Which part of the app to show: the root layout's guards follow this. Pure,
 * tested (gate.test.ts).
 *
 *   onboarding  the slides and Light your flame, until they are done
 *   account     Sign up (with Log in and Maybe later), when signed out and
 *               "Maybe later" wasn't chosen
 *   welcome     "Welcome, Grace", once, straight after signing up
 *   app         the tabs: signed in, or "Maybe later"
 */
import type { Href } from 'expo-router';

export type Section = 'onboarding' | 'account' | 'welcome' | 'app';

export type GateInput = {
  onboarded: boolean;
  signedIn: boolean;
  /** "Maybe later" was chosen. */
  guest: boolean;
  /** Just signed up in this session: show Welcome before Home. */
  welcomePending: boolean;
};

export function routeFor({ onboarded, signedIn, guest, welcomePending }: GateInput): Section {
  if (!onboarded) return 'onboarding';
  if (signedIn) return welcomePending ? 'welcome' : 'app';
  return guest ? 'app' : 'account';
}

/** Where each section starts: a guard that fails sends people here. */
export const SECTION_HOME: Record<Section, Href> = {
  onboarding: '/onboarding',
  account: '/sign-up',
  welcome: '/welcome',
  app: '/',
};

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
