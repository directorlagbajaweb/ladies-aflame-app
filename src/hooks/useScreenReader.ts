import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether VoiceOver or TalkBack is on. Follows changes while the app is open.
 * On web it is always true (a browser can't tell), so screens that change for
 * screen readers use that layout there: Home's stacked verse cards, which
 * also suit a mouse better than a swipe.
 */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => active && setOn(enabled))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return on;
}
