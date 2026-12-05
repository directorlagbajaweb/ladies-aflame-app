import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';

import { Icon } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { WhiteCard } from '@/components/WhiteCard';
import { COLORS, HOME, RADIUS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import {
  NO_PROMPT_RECORD,
  promptDecision,
  recordClosed,
  recordShown,
  SIGNUP_PROMPT_MESSAGE,
  type PromptRecord,
} from '@/content/signupPrompt';
import { useOptionalAuth } from '@/context/AuthContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { loadPromptRecord, savePromptRecord } from '@/services/signupPromptStore';
import { loadDoneDays, toDateKey } from '@/services/streak';

// The showing already announced (its day), so coming back to Home doesn't
// announce it again.
let announcedShowing: string | null = null;

/**
 * Home, for people who chose "Maybe later": "Keep your streak safe on any
 * phone." with Create account and a close button. When it shows is decided
 * in content/signupPrompt.ts. Never when signed in or when accounts are
 * unavailable. Fades in, except with Reduce Motion.
 */
export function SignupPrompt({ style }: { style?: StyleProp<ViewStyle> }) {
  const auth = useOptionalAuth();
  const reduceMotion = useReduceMotion();
  const configured = auth?.configured ?? false;
  const signedIn = auth?.status === 'signedIn';
  const guest = auth?.guest ?? false;
  const startAccount = auth?.startAccount;
  const [open, setOpen] = useState(false);
  const record = useRef<PromptRecord>(NO_PROMPT_RECORD);

  // Decided each time Home comes into view: a day may have been counted, or a
  // new day begun.
  useFocusEffect(
    useCallback(() => {
      if (!configured || signedIn || !guest) {
        setOpen(false);
        return;
      }
      let active = true;
      (async () => {
        const today = toDateKey(new Date());
        const [saved, countedDays] = await Promise.all([loadPromptRecord(), loadDoneDays()]);
        if (!active) return;
        const decision = promptDecision({ configured, signedIn, guest, countedDays, record: saved, today });
        record.current = decision === 'new' ? recordShown(saved, today) : saved;
        if (decision === 'new') await savePromptRecord(record.current);
        if (active) setOpen(decision !== 'hide');
      })();
      return () => {
        active = false;
      };
    }, [configured, signedIn, guest])
  );

  const visible = open && configured && !signedIn && guest;

  // Announced once when it appears.
  useEffect(() => {
    if (!visible) return;
    const showing = `${record.current.shown}:${record.current.lastShown}`;
    if (announcedShowing === showing) return;
    announcedShowing = showing;
    AccessibilityInfo.announceForAccessibility(SIGNUP_PROMPT_MESSAGE);
  }, [visible]);

  const finish = () => {
    record.current = recordClosed(record.current);
    setOpen(false);
    savePromptRecord(record.current);
  };

  if (!visible) return null;

  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(HOME.promptFadeMs)} style={style}>
      <WhiteCard style={styles.card}>
        <View style={styles.top}>
          <Text style={styles.message}>{SIGNUP_PROMPT_MESSAGE}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
            onPress={finish}
            style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
          >
            <Icon name="close" size={HOME.promptCloseIcon} color={COLORS.inkMuted} />
          </Pressable>
        </View>
        <PillButton
          label="Create account"
          onPress={() => {
            // Clears "Maybe later": the guard opens Sign up.
            finish();
            startAccount?.('signUp');
          }}
        />
      </WhiteCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: HOME.promptPadding,
    gap: HOME.promptGap,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: HOME.promptGap,
  },
  message: {
    ...TYPE_ROLES.body,
    flex: 1,
    // Lines up with the middle of the close button.
    paddingTop: Math.max(0, (TAP_TARGET - TYPE_ROLES.body.lineHeight) / 2),
    color: COLORS.ink,
  },
  close: {
    width: TAP_TARGET,
    height: TAP_TARGET,
    // The X sits at the card's corner padding, its target reaching into it.
    marginTop: -HOME.promptCloseInset,
    marginRight: -HOME.promptCloseInset,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  closePressed: {
    backgroundColor: COLORS.whitePressed,
  },
});
