import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { useOptionalAuth } from '@/context/AuthContext';
import type { SavedDeps, SavedState } from '@/services/savedSync';
import type { LocalStore } from '@/services/localStore';
import { savedDevotionals } from '@/services/savedDevotionals';
import { savedVerses } from '@/services/savedVerses';

type SavedList<T> = {
  store: LocalStore<SavedState<T>>;
  setSaved: (item: T, on: boolean, userId: string | null, deps?: SavedDeps) => Promise<void>;
};

const notReadYet = () => null;

function useSaved<T>(list: SavedList<T>) {
  const auth = useOptionalAuth();
  const userId = auth?.status === 'signedIn' ? auth.userId : null;
  const { store } = list;
  useEffect(() => {
    store.load().catch(() => {});
  }, [store]);
  const items = useSyncExternalStore(store.subscribe, store.get, notReadYet)?.items ?? null;
  const setSaved = useCallback(
    (item: T, on: boolean) => {
      list.setSaved(item, on, userId).catch(() => {});
    },
    [list, userId]
  );
  return { items, setSaved };
}

/** Saved devotionals, newest first (null until read), and how to change them. */
export const useSavedDevotionals = () => useSaved(savedDevotionals);

/** Saved Bible verses, newest first (null until read), and how to change them. */
export const useSavedVerses = () => useSaved(savedVerses);
