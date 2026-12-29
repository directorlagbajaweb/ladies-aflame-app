import { useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { CardPill } from '@/components/CardPill';
import { Icon } from '@/components/Icon';
import { ShareButton } from '@/components/ShareButton';
import { TextLink } from '@/components/TextLink';
import { CARD_PILL, COLORS, RADIUS, SPACE, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import type { Devotional } from '@/content/devotionals';
import { saveLabel, SAVED_ANNOUNCEMENT, SYNC_PROMPT, UNSAVED_ANNOUNCEMENT } from '@/content/saved';
import { useOptionalAuth } from '@/context/AuthContext';
import { useSavedDevotionals } from '@/hooks/useSaved';
import { toSaved } from '@/services/savedDevotionals';
import type { DateKey } from '@/services/streak';

type Props = {
  devotional: Devotional;
  /** The devotional's date, kept with the save. */
  date: DateKey;
  /** Buttons before Save (Listen, on Home). */
  children?: ReactNode;
  /** The sync prompt closed: the card can be shorter again. */
  onPromptClose?: () => void;
};

/**
 * The buttons under a day's verse, on Home and Read: Save and Share. A guest
 * who saves is invited to sign in (when accounts work in this build).
 */
export function VerseActions({ devotional, date, children, onPromptClose }: Props) {
  const auth = useOptionalAuth();
  const { items, setSaved } = useSavedDevotionals();
  const [promptOpen, setPromptOpen] = useState(false);
  const saved = !!items?.some((i) => i.day === devotional.day);
  const guest = !!auth?.configured && auth.status === 'signedOut';

  const closePrompt = () => {
    if (!promptOpen) return;
    setPromptOpen(false);
    onPromptClose?.();
  };

  const toggle = () => {
    // Not read from the phone yet: what the tap means isn't known.
    if (!items) return;
    setSaved(toSaved(devotional, date, Date.now()), !saved);
    const prompt = !saved && guest;
    if (prompt) setPromptOpen(true);
    else closePrompt();
    AccessibilityInfo.announceForAccessibility(
      saved ? UNSAVED_ANNOUNCEMENT : prompt ? `${SAVED_ANNOUNCEMENT} ${SYNC_PROMPT}` : SAVED_ANNOUNCEMENT
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {children}
        <CardPill
          icon={saved ? 'bookmarkFilled' : 'bookmark'}
          label={saved ? 'Saved' : 'Save'}
          accessibilityLabel={saveLabel(`${devotional.title}, ${devotional.verse.reference}`, saved)}
          onPress={toggle}
        />
        <ShareButton devotional={devotional} />
      </View>
      {promptOpen && guest && (
        <View style={styles.prompt}>
          <View style={styles.promptText}>
            <Text style={styles.message}>{SYNC_PROMPT}</Text>
            <TextLink
              label="Sign in"
              small
              onPress={() => {
                closePrompt();
                auth?.startAccount('logIn');
              }}
              style={styles.signIn}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
            onPress={closePrompt}
            style={styles.close}
          >
            <Icon name="close" size={CARD_PILL.iconSize} color={COLORS.inkMuted} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: SPACE.md,
  },
  // Wraps with large text.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
  },
  prompt: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.image,
    backgroundColor: COLORS.blushTile,
  },
  promptText: {
    flex: 1,
    paddingTop: SPACE.md,
    paddingLeft: SPACE.md,
  },
  message: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.ink,
  },
  // Lines its words up with the message.
  signIn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  close: {
    width: TAP_TARGET,
    height: TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
