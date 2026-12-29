import { useSyncExternalStore } from 'react';
import { Alert, Platform, Share } from 'react-native';

import { CardPill } from '@/components/CardPill';
import type { Devotional } from '@/content/devotionals';
import { shareLabel, shareMessage } from '@/content/devotionals/share';

// Phones always have a share sheet; some browsers don't. The pages are
// pre-rendered, so the server's answer for web is always no.
const noSubscription = () => () => {};
const canShare = () => Platform.OS !== 'web' || typeof navigator.share === 'function';
const canShareOnServer = () => Platform.OS !== 'web';

async function share(devotional: Devotional) {
  try {
    await Share.share({ message: shareMessage(devotional) });
  } catch {
    // Browsers also reject when the reader just closes the sheet.
    if (Platform.OS !== 'web') Alert.alert("Couldn't open sharing", 'Please try again.');
  }
}

/**
 * Share, on the white verse cards (Home and Read): opens the
 * phone's share sheet with the day's title and reference. Not shown in
 * browsers that can't share.
 */
export function ShareButton({ devotional }: { devotional: Devotional }) {
  const available = useSyncExternalStore(noSubscription, canShare, canShareOnServer);
  if (!available) return null;
  return (
    <CardPill
      icon="share"
      label="Share"
      accessibilityLabel={shareLabel(devotional)}
      onPress={() => share(devotional)}
    />
  );
}
