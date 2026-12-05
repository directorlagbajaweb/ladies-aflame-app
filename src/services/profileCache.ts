import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * The signed-in person's first name, kept on the phone so Home can greet them
 * at once and offline. Only the name and the account's id: never the email.
 */

const KEY = 'ladiesaflame.profile';

type Cached = { userId: string; firstName: string };

export async function loadCachedName(userId: string): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as Partial<Cached>;
    return cached.userId === userId && typeof cached.firstName === 'string' ? cached.firstName : null;
  } catch {
    return null;
  }
}

export async function saveCachedName(userId: string, firstName: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ userId, firstName } satisfies Cached));
  } catch {
    // Only a cache: the name is read from Supabase again next time.
  }
}

export async function clearCachedName(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Only a cache.
  }
}
