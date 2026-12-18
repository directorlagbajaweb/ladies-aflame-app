import { Platform } from 'react-native';

import type { IconName } from '@/components/Icon';

/** The five tabs, in order. `name` is the route file in src/app/(tabs). */
export const TABS = [
  { name: 'index', href: '/', label: 'Home', icon: 'flame' },
  { name: 'bible', href: '/bible', label: 'Bible', icon: 'book' },
  { name: 'stories', href: '/stories', label: 'Stories', icon: 'stories' },
  { name: 'journal', href: '/journal', label: 'Journal', icon: 'journal' },
  { name: 'profile', href: '/profile', label: 'Profile', icon: 'person' },
] as const satisfies readonly { name: string; href: string; label: string; icon: IconName }[];

/**
 * The tabs the bar shows on a platform. On web there is no Journal tab: the
 * journal can't be used there (src/app/(tabs)/journal.web.tsx sends /journal
 * to Home). iOS and Android show all five.
 */
export function visibleTabs(os: typeof Platform.OS) {
  return os === 'web' ? TABS.filter((tab) => tab.name !== 'journal') : TABS;
}

export const VISIBLE_TABS = visibleTabs(Platform.OS);
