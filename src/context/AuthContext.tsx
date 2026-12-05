import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

import { isAlreadyRegistered, mapAuthError, PROBLEMS, type AuthProblem } from '@/content/account/errors';
import { profileAction } from '@/content/account/gate';
import { checkName } from '@/content/account/validation';
import { clearCachedName, loadCachedName, saveCachedName } from '@/services/profileCache';
import { isSupabaseConfigured, supabase } from '@/services/supabase';

/*
 * Who is signed in, and the sign-up steps. The root layout's guards follow
 * `status`, `guest` and `welcomePending` (see routeFor in gate.ts).
 *
 * Privacy: nothing here is logged. The password is passed straight to
 * Supabase and never kept. The journal is never sent anywhere.
 */

export const GUEST_KEY = 'ladiesaflame.guest';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

/** A sign-up waiting for its 6-digit code (Confirm email on). */
export type PendingSignUp = {
  email: string;
  firstName: string;
  /** When the last code was sent (ms). */
  codeSentAt: number;
};

/** What happens after Create account. */
export type SignUpResult =
  | { ok: true; next: 'welcome' | 'code' }
  | { ok: false; problem: AuthProblem };

export type ActionResult = { ok: true } | { ok: false; problem: AuthProblem };

type AuthContextValue = {
  /** False in a build without the Supabase settings: accounts are unavailable. */
  configured: boolean;
  status: AuthStatus;
  /** True once the session and the "Maybe later" choice have been read. */
  loaded: boolean;
  userId: string | null;
  firstName: string | null;
  /** "Maybe later" was chosen. */
  guest: boolean;
  /** Just signed up: Welcome comes before Home. */
  welcomePending: boolean;
  pendingSignUp: PendingSignUp | null;
  signUp: (input: { firstName: string; email: string; password: string }) => Promise<SignUpResult>;
  verifySignUpCode: (code: string) => Promise<ActionResult>;
  resendSignUpCode: () => Promise<ActionResult>;
  chooseMaybeLater: () => Promise<void>;
  finishWelcome: () => void;
  /**
   * TEMP DEV: forgets "Maybe later", so Sign up shows again after onboarding.
   * Doesn't sign out. Used only by the development-only onboarding reset.
   */
  resetMaybeLater: () => Promise<void>;
  /**
   * TEMP DEV: "Start over as a new user". Signs out on this phone only (other
   * phones stay signed in; nothing is deleted on the server), forgets "Maybe
   * later", the cached name and any sign-up in progress. The journal, its key,
   * the streak and reminders are untouched. Resolves false if signing out
   * failed (offline, say): the rest is still cleared.
   */
  startOverForDev: () => Promise<boolean>;
};

const notConfigured: AuthProblem = { kind: 'notConfigured', message: PROBLEMS.notConfigured };

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

/** For screens that can show without the provider (the gallery): null outside it. */
export const useOptionalAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isSupabaseConfigured ? 'loading' : 'signedOut');
  const [user, setUser] = useState<User | null>(null);
  const [guest, setGuest] = useState(false);
  const [guestRead, setGuestRead] = useState(false);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [welcomePending, setWelcomePending] = useState(false);
  const [pendingSignUp, setPendingSignUp] = useState<PendingSignUp | null>(null);
  // The name typed at sign-up, for creating the profile once signed in.
  const signUpName = useRef<string | null>(null);
  // TEMP DEV: set by resetMaybeLater, so a launch read finishing later can't bring it back.
  const guestReset = useRef(false);

  // "Maybe later", remembered between launches.
  useEffect(() => {
    AsyncStorage.getItem(GUEST_KEY)
      .then((v) => {
        if (!guestReset.current) setGuest(v === 'true');
      })
      .catch(() => {})
      .finally(() => setGuestRead(true));
  }, []);

  // The saved session, then every change (sign-in, refresh, sign-out).
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.session?.user ?? null);
        setStatus(data.session ? 'signedIn' : 'signedOut');
      })
      .catch(() => active && setStatus('signedOut'));
    // Synchronous, as supabase-js asks: no Supabase calls inside the callback.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION') return;
      setUser(session?.user ?? null);
      setStatus(session ? 'signedIn' : 'signedOut');
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = user?.id ?? null;
  const metadataName = user?.user_metadata?.first_name as unknown;

  // Signed in: no longer a guest.
  useEffect(() => {
    if (status !== 'signedIn' || !guest) return;
    setGuest(false);
    AsyncStorage.removeItem(GUEST_KEY).catch(() => {});
  }, [status, guest]);

  // Signed in: the first name, from the phone at once, then from the profile.
  // A missing profile (just signed up) is created once with set_first_name.
  // Offline or failing: tried again on the next sign-in or launch.
  useEffect(() => {
    if (!supabase || status !== 'signedIn' || !userId) {
      if (status === 'signedOut') setFirstName(null);
      return;
    }
    const client = supabase;
    let active = true;
    (async () => {
      const cached = await loadCachedName(userId);
      if (active && cached) setFirstName(cached);
      try {
        const { data, error } = await client.from('profiles').select('first_name').eq('id', userId).maybeSingle();
        if (error || !active) return;
        const found = (data?.first_name as string | undefined) ?? null;
        if (found) {
          setFirstName(found);
          saveCachedName(userId, found);
          return;
        }
        const action = profileAction(found, signUpName.current ?? metadataName, checkName);
        if (action.kind !== 'save') return;
        // Shown straight away; saved for good below.
        setFirstName(action.firstName);
        const saved = await client.rpc('set_first_name', { p_first_name: action.firstName });
        if (!saved.error && active) {
          const name = typeof saved.data === 'string' && saved.data ? saved.data : action.firstName;
          setFirstName(name);
          saveCachedName(userId, name);
        }
      } catch {
        // Offline: the cached name (if any) stays.
      }
    })();
    return () => {
      active = false;
    };
  }, [status, userId, metadataName]);

  // Signed out (later: Log out): forget the cached name.
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (status === 'signedIn') wasSignedIn.current = true;
    else if (status === 'signedOut' && wasSignedIn.current) {
      wasSignedIn.current = false;
      clearCachedName();
    }
  }, [status]);

  const signUp = useCallback<AuthContextValue['signUp']>(async ({ firstName: name, email, password }) => {
    if (!supabase) return { ok: false, problem: notConfigured };
    // Set first: with Confirm email off, the session (and the guard's move to
    // Welcome) can arrive before signUp returns.
    signUpName.current = name;
    setWelcomePending(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { first_name: name } },
      });
      if (error) throw error;
      if (isAlreadyRegistered(data.user)) {
        setWelcomePending(false);
        return { ok: false, problem: mapAuthError({ code: 'user_already_exists' }) };
      }
      if (data.session) {
        setPendingSignUp(null);
        return { ok: true, next: 'welcome' };
      }
      setPendingSignUp({ email, firstName: name, codeSentAt: Date.now() });
      return { ok: true, next: 'code' };
    } catch (error) {
      setWelcomePending(false);
      signUpName.current = null;
      return { ok: false, problem: mapAuthError(error) };
    }
  }, []);

  const verifySignUpCode = useCallback<AuthContextValue['verifySignUpCode']>(
    async (code) => {
      if (!supabase) return { ok: false, problem: notConfigured };
      if (!pendingSignUp) return { ok: false, problem: mapAuthError(null) };
      try {
        setWelcomePending(true);
        const { error } = await supabase.auth.verifyOtp({ email: pendingSignUp.email, token: code, type: 'signup' });
        if (error) throw error;
        setPendingSignUp(null);
        return { ok: true };
      } catch (error) {
        return { ok: false, problem: mapAuthError(error, { codeSentAt: pendingSignUp.codeSentAt }) };
      }
    },
    [pendingSignUp]
  );

  const resendSignUpCode = useCallback<AuthContextValue['resendSignUpCode']>(async () => {
    if (!supabase) return { ok: false, problem: notConfigured };
    if (!pendingSignUp) return { ok: false, problem: mapAuthError(null) };
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: pendingSignUp.email });
      if (error) throw error;
      setPendingSignUp({ ...pendingSignUp, codeSentAt: Date.now() });
      return { ok: true };
    } catch (error) {
      return { ok: false, problem: mapAuthError(error) };
    }
  }, [pendingSignUp]);

  const chooseMaybeLater = useCallback(async () => {
    try {
      await AsyncStorage.setItem(GUEST_KEY, 'true');
    } catch {
      // Still opens the app; Sign up shows again on the next launch.
    }
    setGuest(true);
  }, []);

  // TEMP DEV: see resetMaybeLater in AuthContextValue.
  const resetMaybeLater = useCallback(async () => {
    guestReset.current = true;
    setGuest(false);
    try {
      await AsyncStorage.removeItem(GUEST_KEY);
    } catch {
      // Cleared for now; it may return on the next launch.
    }
  }, []);

  // TEMP DEV: see startOverForDev in AuthContextValue.
  const startOverForDev = useCallback(async () => {
    let signedOut = true;
    if (supabase) {
      try {
        // 'local': only this phone's session; the server keeps the account.
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        signedOut = !error;
      } catch {
        signedOut = false;
      }
    }
    signUpName.current = null;
    setPendingSignUp(null);
    setWelcomePending(false);
    setFirstName(null);
    await clearCachedName();
    await resetMaybeLater();
    return signedOut;
  }, [resetMaybeLater]);

  const finishWelcome = useCallback(() => {
    signUpName.current = null;
    setWelcomePending(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      status,
      loaded: guestRead && status !== 'loading',
      userId,
      firstName,
      guest,
      welcomePending,
      pendingSignUp,
      signUp,
      verifySignUpCode,
      resendSignUpCode,
      chooseMaybeLater,
      finishWelcome,
      resetMaybeLater,
      startOverForDev,
    }),
    [
      status,
      guestRead,
      userId,
      firstName,
      guest,
      welcomePending,
      pendingSignUp,
      signUp,
      verifySignUpCode,
      resendSignUpCode,
      chooseMaybeLater,
      finishWelcome,
      resetMaybeLater,
      startOverForDev,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
