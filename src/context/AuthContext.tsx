import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

import {
  isAlreadyRegistered,
  isOfflineError,
  mapAuthError,
  PROBLEMS,
  resetRequestResult,
  type AuthProblem,
  type ResetRequestResult,
} from '@/content/account/errors';
import { profileAction } from '@/content/account/gate';
import { checkName } from '@/content/account/validation';
import { deleteAccountOnServer } from '@/services/accountDelete';
import { clearCachedName, loadCachedName, saveCachedName } from '@/services/profileCache';
import { clearSavedReactions } from '@/services/reactionsCache';
import { forgetStreakSession, streakBeforeLogOut, syncStreak } from '@/services/streakSync';
import { isSupabaseConfigured, supabase } from '@/services/supabase';

/*
 * Who is signed in, and the sign-up, log-in and password reset steps. The
 * root layout's guards follow `status`, `guest`, `welcomePending` and
 * `recoveryPending` (see routeFor in gate.ts).
 *
 * Privacy: nothing here is logged. The password is passed straight to
 * Supabase and never kept. The journal is never sent anywhere; signed in, the
 * streak's dates are copied to the account (streakSync.ts).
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

/** A password reset waiting for its 6-digit code. */
export type PendingRecovery = {
  email: string;
  /** When the last code was sent (ms). */
  codeSentAt: number;
};

/** What happens after Log in. 'code': the email was never confirmed; a new code went out. */
export type LogInResult = { ok: true } | { ok: false; problem: AuthProblem; next?: 'code' };

type AuthContextValue = {
  /** False in a build without the Supabase settings: accounts are unavailable. */
  configured: boolean;
  status: AuthStatus;
  /** True once the session and the "Maybe later" choice have been read. */
  loaded: boolean;
  userId: string | null;
  /** The signed-in account's email, for Profile. */
  email: string | null;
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
  logIn: (input: { email: string; password: string }) => Promise<LogInResult>;
  /**
   * Signs out on this phone only; other phones stay signed in. First tries
   * (briefly) to send any queued streak days. The phone keeps its streak.
   */
  logOut: () => Promise<void>;
  /**
   * The session ended without Log out (it couldn't be refreshed, after a
   * password reset on another phone, say): Log in says so.
   */
  signedOutElsewhere: boolean;
  /** The account section opens on Log in rather than Sign up. */
  preferLogIn: boolean;
  pendingRecovery: PendingRecovery | null;
  /** Signed in with a reset code: the guard shows the new password screen. */
  recoveryPending: boolean;
  requestPasswordReset: (email: string) => Promise<ResetRequestResult>;
  verifyRecoveryCode: (code: string) => Promise<ActionResult>;
  resendRecoveryCode: () => Promise<ActionResult>;
  setNewPassword: (password: string) => Promise<ActionResult>;
  /** Gives up on a reset after its code signed in: signs out on this phone, back to Log in. */
  cancelRecovery: () => Promise<void>;
  /** A new password was just saved: Home says so once. */
  passwordChanged: boolean;
  clearPasswordChanged: () => void;
  /**
   * Deletes the account on the server (delete_my_account), then signs out
   * here and clears the account's data on this phone: the cached name, any
   * sign-up or reset in progress, and the streak (days, owner and upload
   * queue: it starts again from zero). The journal, its key and reminders
   * stay. On any failure nothing here changes.
   */
  deleteAccount: () => Promise<ActionResult>;
  /** Home came into view: sends queued streak days (merges first if not done yet). */
  syncStreakNow: () => void;
  /** The account was just deleted: Sign up says so. */
  accountDeleted: boolean;
  /** From "Maybe later" to Sign up or Log in (Profile's Create your account card). */
  startAccount: (screen: 'signUp' | 'logIn') => Promise<void>;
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
  const [signedOutElsewhere, setSignedOutElsewhere] = useState(false);
  const [logInFirst, setLogInFirst] = useState(false);
  const [pendingRecovery, setPendingRecovery] = useState<PendingRecovery | null>(null);
  const [recoveryPending, setRecoveryPending] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [accountDeleted, setAccountDeleted] = useState(false);
  // Set just before this app signs out, so that sign-out isn't taken for one
  // that happened elsewhere.
  const localSignOut = useRef(false);
  // A session has been seen since launch (or was saved from before).
  const hadSession = useRef(false);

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
      .then(({ data, error }) => {
        if (!active) return;
        if (data.session) hadSession.current = true;
        // A saved session the server refused to refresh: signed out elsewhere.
        // (Offline keeps the session, so that isn't this.)
        else if (error && !isOfflineError(error)) setSignedOutElsewhere(true);
        setUser(data.session?.user ?? null);
        setStatus(data.session ? 'signedIn' : 'signedOut');
      })
      .catch(() => active && setStatus('signedOut'));
    // Synchronous, as supabase-js asks: no Supabase calls inside the callback.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION') return;
      if (session) {
        hadSession.current = true;
        localSignOut.current = false;
        setSignedOutElsewhere(false);
        setLogInFirst(false);
        setAccountDeleted(false);
      } else if (event === 'SIGNED_OUT') {
        if (localSignOut.current) localSignOut.current = false;
        else if (hadSession.current) setSignedOutElsewhere(true);
        hadSession.current = false;
      }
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

  // Streak sync while signed in: at sign-in or launch, and each time the app
  // returns to the foreground (Home coming into view calls syncStreakNow).
  useEffect(() => {
    if (status === 'signedOut') forgetStreakSession();
    if (!supabase || status !== 'signedIn' || !userId) return;
    syncStreak(userId).catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncStreak(userId).catch(() => {});
    });
    return () => subscription.remove();
  }, [status, userId]);

  const syncStreakNow = useCallback(() => {
    if (supabase && status === 'signedIn' && userId) syncStreak(userId).catch(() => {});
  }, [status, userId]);

  // Signed out (later: Log out): forget the cached name.
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (status === 'signedIn') wasSignedIn.current = true;
    else if (status === 'signedOut' && wasSignedIn.current) {
      wasSignedIn.current = false;
      clearCachedName();
    }
    // Signed out for any reason (Log out, Delete account, the session ended,
    // or a launch without a session): no account's reactions stay on the phone.
    if (status === 'signedOut') clearSavedReactions();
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
    setAccountDeleted(false);
    setLogInFirst(false);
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

  /** Signs out on this phone only (Supabase removes the session first, so it works offline). */
  const signOutHere = useCallback(async (): Promise<boolean> => {
    if (!supabase) return true;
    localSignOut.current = true;
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      return !error;
    } catch {
      return false;
    }
  }, []);

  const logIn = useCallback<AuthContextValue['logIn']>(async ({ email, password }) => {
    if (!supabase) return { ok: false, problem: notConfigured };
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setSignedOutElsewhere(false);
      return { ok: true };
    } catch (error) {
      const problem = mapAuthError(error);
      if (problem.kind !== 'emailNotConfirmed') return { ok: false, problem };
      // Never confirmed: send a new sign-up code and open the code screen.
      // Even if sending fails (too soon), the last code may still work there.
      try {
        await supabase.auth.resend({ type: 'signup', email });
      } catch {
        // The code screen offers Resend.
      }
      setPendingSignUp({ email, firstName: '', codeSentAt: Date.now() });
      return { ok: false, problem, next: 'code' };
    }
  }, []);

  const logOut = useCallback(async () => {
    // Never blocks: gives up on the upload after a few seconds (offline).
    if (userId) await streakBeforeLogOut(userId).catch(() => {});
    await signOutHere();
    setSignedOutElsewhere(false);
    setLogInFirst(false);
    setFirstName(null);
    await clearCachedName();
  }, [signOutHere, userId]);

  const requestPasswordReset = useCallback<AuthContextValue['requestPasswordReset']>(async (email) => {
    if (!supabase) return { sent: false, problem: notConfigured };
    let error: unknown = null;
    try {
      ({ error } = await supabase.auth.resetPasswordForEmail(email));
    } catch (thrown) {
      error = thrown;
    }
    const result = resetRequestResult(error);
    if (result.sent) setPendingRecovery({ email, codeSentAt: Date.now() });
    return result;
  }, []);

  const verifyRecoveryCode = useCallback<AuthContextValue['verifyRecoveryCode']>(
    async (code) => {
      if (!supabase) return { ok: false, problem: notConfigured };
      if (!pendingRecovery) return { ok: false, problem: mapAuthError(null) };
      // First: the right code signs in, and the guard must go to the new
      // password, not Home.
      setRecoveryPending(true);
      try {
        const { error } = await supabase.auth.verifyOtp({
          email: pendingRecovery.email,
          token: code,
          type: 'recovery',
        });
        if (error) throw error;
        return { ok: true };
      } catch (error) {
        setRecoveryPending(false);
        return { ok: false, problem: mapAuthError(error, { codeSentAt: pendingRecovery.codeSentAt }) };
      }
    },
    [pendingRecovery]
  );

  const resendRecoveryCode = useCallback<AuthContextValue['resendRecoveryCode']>(async () => {
    if (!pendingRecovery) return { ok: false, problem: mapAuthError(null) };
    const result = await requestPasswordReset(pendingRecovery.email);
    return result.sent ? { ok: true } : { ok: false, problem: result.problem };
  }, [pendingRecovery, requestPasswordReset]);

  const setNewPassword = useCallback<AuthContextValue['setNewPassword']>(async (password) => {
    if (!supabase) return { ok: false, problem: notConfigured };
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    } catch (error) {
      return { ok: false, problem: mapAuthError(error) };
    }
    // Every other phone is signed out; this one stays. A failure here
    // (offline) doesn't undo the new password.
    try {
      await supabase.auth.signOut({ scope: 'others' });
    } catch {
      // Their sessions still end when they next try to refresh with the old one.
    }
    setPendingRecovery(null);
    setPasswordChanged(true);
    setRecoveryPending(false);
    return { ok: true };
  }, []);

  const cancelRecovery = useCallback(async () => {
    await signOutHere();
    setRecoveryPending(false);
    setPendingRecovery(null);
    setLogInFirst(true);
  }, [signOutHere]);

  const clearPasswordChanged = useCallback(() => setPasswordChanged(false), []);

  const deleteAccount = useCallback<AuthContextValue['deleteAccount']>(async () => {
    if (!supabase) return { ok: false, problem: notConfigured };
    // Wipes the streak on this phone only once the server has deleted.
    const decision = await deleteAccountOnServer(supabase);
    if (decision.kind === 'kept') return { ok: false, problem: decision.problem };
    // Deleted. First, so Sign up opens with the banner.
    setAccountDeleted(true);
    // The server has already ended the session; this removes it here.
    await signOutHere();
    signUpName.current = null;
    setFirstName(null);
    setPendingSignUp(null);
    setPendingRecovery(null);
    setRecoveryPending(false);
    setWelcomePending(false);
    setSignedOutElsewhere(false);
    setLogInFirst(false);
    setPasswordChanged(false);
    await clearCachedName();
    return { ok: true };
  }, [signOutHere]);

  const startAccount = useCallback<AuthContextValue['startAccount']>(async (screen) => {
    setLogInFirst(screen === 'logIn');
    setAccountDeleted(false);
    // No longer a guest: the guard opens Sign up or Log in. "Maybe later"
    // there brings the guest choice back.
    setGuest(false);
    try {
      await AsyncStorage.removeItem(GUEST_KEY);
    } catch {
      // The guest choice may return on the next launch.
    }
  }, []);

  // TEMP DEV: see startOverForDev in AuthContextValue.
  const startOverForDev = useCallback(async () => {
    const signedOut = await signOutHere();
    signUpName.current = null;
    setPendingSignUp(null);
    setPendingRecovery(null);
    setRecoveryPending(false);
    setSignedOutElsewhere(false);
    setLogInFirst(false);
    setWelcomePending(false);
    setFirstName(null);
    await clearCachedName();
    await resetMaybeLater();
    return signedOut;
  }, [resetMaybeLater, signOutHere]);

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
      email: user?.email ?? null,
      firstName,
      guest,
      welcomePending,
      pendingSignUp,
      signUp,
      verifySignUpCode,
      resendSignUpCode,
      chooseMaybeLater,
      finishWelcome,
      logIn,
      logOut,
      signedOutElsewhere,
      preferLogIn: signedOutElsewhere || logInFirst,
      pendingRecovery,
      recoveryPending,
      requestPasswordReset,
      verifyRecoveryCode,
      resendRecoveryCode,
      setNewPassword,
      cancelRecovery,
      passwordChanged,
      clearPasswordChanged,
      deleteAccount,
      accountDeleted,
      syncStreakNow,
      startAccount,
      resetMaybeLater,
      startOverForDev,
    }),
    [
      status,
      guestRead,
      userId,
      user?.email,
      firstName,
      guest,
      welcomePending,
      pendingSignUp,
      signUp,
      verifySignUpCode,
      resendSignUpCode,
      chooseMaybeLater,
      finishWelcome,
      logIn,
      logOut,
      signedOutElsewhere,
      logInFirst,
      pendingRecovery,
      recoveryPending,
      requestPasswordReset,
      verifyRecoveryCode,
      resendRecoveryCode,
      setNewPassword,
      cancelRecovery,
      passwordChanged,
      clearPasswordChanged,
      deleteAccount,
      accountDeleted,
      syncStreakNow,
      startAccount,
      resetMaybeLater,
      startOverForDev,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
