import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { PillButton } from '@/components/PillButton';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT, COLORS, LARGE_TEXT, REMINDERS, TYPE_ROLES } from '@/constants/theme';
import { DELETE_WORD, isDeleteConfirmed } from '@/content/account/deleteAccount';
import type { AuthProblem } from '@/content/account/errors';
import { useAuth } from '@/context/AuthContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export const DELETE_EXPLANATION =
  'This permanently deletes your account, your saved streak and your saved devotionals and Bible verses. Journal entries stay on this phone until you delete the app.';

/**
 * Delete account, as a white sheet from the bottom: what it deletes, a field
 * to type DELETE, and the red button, disabled until DELETE is typed. On
 * success the guard opens Sign up ("Your account has been deleted."). On any
 * failure the sheet stays open with the message and nothing on this phone
 * changes. It can't be closed while deleting.
 */
export function DeleteAccountSheet({ visible, onClose }: Props) {
  const reduceMotion = useReduceMotion();
  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      {/* Mounted only while open, so each opening starts empty. */}
      {visible && <Sheet onClose={onClose} />}
    </Modal>
  );
}

function Sheet({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { deleteAccount } = useAuth();
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const confirmed = isDeleteConfirmed(typed);

  const close = () => {
    if (!busy) onClose();
  };

  const confirm = async () => {
    if (!confirmed || busy) return;
    setProblem(null);
    setBusy(true);
    const result = await deleteAccount();
    // Deleted: signed out, and the guard replaces Profile (and this sheet) with Sign up.
    if (!result.ok) {
      setBusy(false);
      setProblem(result.problem);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior="padding">
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} importantForAccessibility="no" />
      <View style={styles.sheet} accessibilityViewIsModal>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + ACCOUNT.panelPaddingBottom }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text
            style={styles.title}
            accessibilityRole="header"
            maxFontSizeMultiplier={LARGE_TEXT.titleMaxSize / TYPE_ROLES.h2.fontSize}
          >
            Delete account
          </Text>
          <Text style={styles.body}>{DELETE_EXPLANATION}</Text>

          {problem && (
            <View style={styles.banner}>
              <Banner kind={problem.kind === 'offline' ? 'offline' : 'error'} message={problem.message} />
            </View>
          )}

          <View style={styles.field}>
            <TextField
              label={`Type ${DELETE_WORD} to confirm`}
              value={typed}
              onChangeText={setTyped}
              state={focused ? 'focused' : confirmed ? 'valid' : 'empty'}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              returnKeyType="done"
              onSubmitEditing={confirm}
              editable={!busy}
            />
          </View>

          <PillButton
            label="Delete account"
            variant="danger"
            onPress={confirm}
            loading={busy}
            disabled={!confirmed}
            accessibilityHint={confirmed ? 'Deletes your account for good.' : `Type ${DELETE_WORD} first.`}
            style={styles.button}
          />
          <View style={styles.links}>
            <TextLink label="Cancel" onPress={close} disabled={busy} />
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: REMINDERS.backdrop,
  },
  // Never taller than the screen: it scrolls inside at large text.
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: ACCOUNT.panelRadius,
    borderTopRightRadius: ACCOUNT.panelRadius,
    backgroundColor: COLORS.white,
  },
  content: {
    paddingTop: ACCOUNT.panelPaddingTop,
    paddingHorizontal: ACCOUNT.panelPaddingX,
  },
  title: {
    ...TYPE_ROLES.h2,
    color: COLORS.ink,
    textAlign: 'center',
  },
  body: {
    ...TYPE_ROLES.body,
    marginTop: ACCOUNT.headerGap * 2,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  banner: {
    marginTop: ACCOUNT.formTop,
  },
  field: {
    marginTop: ACCOUNT.formTop,
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
  links: {
    marginTop: ACCOUNT.linksTop,
    alignItems: 'center',
  },
});
