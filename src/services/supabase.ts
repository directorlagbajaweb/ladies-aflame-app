import { AppState, Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { encryptedSessionStorage } from '@/services/sessionStorage';

/*
 * The one Supabase client. The URL and the public (anon or publishable) key
 * come from .env (EXPO_PUBLIC_…, written into the app at build time; never
 * logged). The service_role or secret key never belongs here.
 *
 * Without them (a build made without .env) the client is null: accounts are
 * unavailable, Sign up says so, and "Maybe later" still opens the whole app.
 */

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** An http(s) address; anything else (a typo in .env) counts as not set. */
function isWebAddress(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = isWebAddress(url) && !!key;

/**
 * The project address and the public key, for requests made outside
 * supabase-js: the story pictures, which expo-image fetches itself (it sends
 * the same headers supabase-js would). Null without .env.
 */
export const supabasePublic: { url: string; key: string } | null = isSupabaseConfigured
  ? { url: url!.replace(/\/+$/, ''), key: key! }
  : null;

// Development only, and never the values themselves.
if (__DEV__ && (url || key) && !isSupabaseConfigured) {
  console.warn('Supabase: EXPO_PUBLIC_SUPABASE_URL in .env is not a valid https address, so accounts are off.');
}

const native = Platform.OS !== 'web';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, key!, {
      auth: {
        // On the phone the session is encrypted (sessionStorage.ts). On web
        // supabase-js uses the browser's own storage.
        storage: native ? encryptedSessionStorage : undefined,
        autoRefreshToken: true,
        persistSession: true,
        // Codes, not links: nothing arrives through a URL.
        detectSessionInUrl: false,
      },
    })
  : null;

// On the phone, refresh the session only while the app is open (Supabase's
// advice for React Native: timers don't run in the background).
if (supabase && native) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
