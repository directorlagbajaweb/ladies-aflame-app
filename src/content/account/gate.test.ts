import { checkName } from './validation';
import { profileAction, routeFor, SECTION_HOME, sectionHome } from './gate';

describe('routeFor', () => {
  const base = { onboarded: true, signedIn: false, guest: false, welcomePending: false };

  it('shows onboarding until the flame is lit, whatever else is true', () => {
    for (const signedIn of [false, true])
      for (const guest of [false, true])
        expect(routeFor({ onboarded: false, signedIn, guest, welcomePending: false })).toBe('onboarding');
  });

  it('shows Sign up after the flame when signed out', () => {
    expect(routeFor(base)).toBe('account');
    // A welcome waiting for a sign-up that hasn't finished doesn't skip Sign up.
    expect(routeFor({ ...base, welcomePending: true })).toBe('account');
  });

  it('goes to the app after "Maybe later", every time', () => {
    expect(routeFor({ ...base, guest: true })).toBe('app');
  });

  it('shows Welcome once right after signing up, then the app', () => {
    expect(routeFor({ ...base, signedIn: true, welcomePending: true })).toBe('welcome');
    expect(routeFor({ ...base, signedIn: true })).toBe('app');
  });

  it('takes returning signed-in people straight to the app', () => {
    expect(routeFor({ ...base, signedIn: true, guest: true })).toBe('app');
  });

  it('starts each section at its first screen', () => {
    expect(SECTION_HOME).toEqual({
      onboarding: '/onboarding',
      account: '/sign-up',
      welcome: '/welcome',
      recovery: '/new-password',
      app: '/',
    });
  });

  it('asks for the new password first after a reset code signs in', () => {
    expect(routeFor({ ...base, signedIn: true, recoveryPending: true })).toBe('recovery');
    // Even over a welcome.
    expect(routeFor({ ...base, signedIn: true, recoveryPending: true, welcomePending: true })).toBe('recovery');
    // A reset waiting for its code doesn't skip Log in.
    expect(routeFor({ ...base, recoveryPending: true })).toBe('account');
    // Once the password is saved: the app.
    expect(routeFor({ ...base, signedIn: true })).toBe('app');
  });

  it('goes to Sign up after logging out, even if "Maybe later" was chosen before signing in', () => {
    // Signing in clears the guest choice, so logging out leaves it false.
    const section = routeFor({ ...base, signedIn: false, guest: false });
    expect(section).toBe('account');
    expect(sectionHome(section)).toBe('/sign-up');
  });

  it('opens Log in instead when the session ended by itself', () => {
    expect(sectionHome('account', true)).toBe('/log-in');
    // Only the account section changes.
    expect(sectionHome('app', true)).toBe('/');
    expect(sectionHome('onboarding', true)).toBe('/onboarding');
  });
});

describe('profileAction', () => {
  it('does nothing until the profile has been looked up, or when it has a name', () => {
    expect(profileAction(undefined, 'Grace', checkName)).toEqual({ kind: 'none' });
    expect(profileAction('Grace', 'Someone else', checkName)).toEqual({ kind: 'none' });
  });

  it('saves the sign-up name, cleaned, when there is no profile yet', () => {
    expect(profileAction(null, '  Mary   Anne ', checkName)).toEqual({ kind: 'save', firstName: 'Mary Anne' });
  });

  it('reports a missing name when none was given or it is not valid', () => {
    expect(profileAction(null, undefined, checkName)).toEqual({ kind: 'missing' });
    expect(profileAction(null, '', checkName)).toEqual({ kind: 'missing' });
    expect(profileAction(null, 42, checkName)).toEqual({ kind: 'missing' });
    expect(profileAction(null, 'Grace2', checkName)).toEqual({ kind: 'missing' });
  });
});
