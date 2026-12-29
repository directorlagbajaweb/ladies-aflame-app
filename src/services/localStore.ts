import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * One value kept on the phone and shared by every screen: a change on one
 * (Save on Home) shows on the others at once. Made for useSyncExternalStore.
 */

export type LocalStore<T> = {
  /** The value, or null until it has been read. */
  get: () => T | null;
  subscribe: (listener: () => void) => () => void;
  /** Reads it once. Rejects if the phone's storage fails; asking again tries again. */
  load: () => Promise<T>;
  /**
   * Changes the value (after reading it) and writes it. Never writes over a
   * value it couldn't read. Resolves once written.
   */
  update: (change: (value: T) => T) => Promise<T>;
};

/** `parse` gets the saved JSON (null for none) and must never throw. */
export function createLocalStore<T>(key: string, parse: (saved: unknown) => T): LocalStore<T> {
  let value: T | null = null;
  let loading: Promise<T> | null = null;
  // Writes go one after another, so the last change is what stays.
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  const load = () => {
    if (value !== null) return Promise.resolve(value);
    loading ??= AsyncStorage.getItem(key)
      .then((raw) => {
        let saved: unknown = null;
        try {
          saved = raw ? JSON.parse(raw) : null;
        } catch {
          // Damaged: counts as nothing saved.
        }
        value = parse(saved);
        emit();
        return value;
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  };

  return {
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    update: async (change) => {
      await load();
      const next = change(value as T);
      if (next === value) return next;
      value = next;
      emit();
      const write = writes.then(() => AsyncStorage.setItem(key, JSON.stringify(next)));
      writes = write.catch(() => {});
      await write;
      return next;
    },
  };
}
