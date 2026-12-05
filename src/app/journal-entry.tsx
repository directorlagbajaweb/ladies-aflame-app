import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import {
  BUTTON,
  COLORS,
  DISABLED_OPACITY,
  JOURNAL,
  JOURNAL_ENTRY,
  RADIUS,
  SPACING,
  STACK_SCREEN,
  TYPE,
} from '@/constants/theme';
import { dayToShow } from '@/content/devotionals/today';
import { getPreviewDay } from '@/dev/dayPreview';
import {
  getEntry,
  isJournalAvailable,
  saveEntry,
  updateEntry,
} from '@/services/storage';
import { toDateKey } from '@/services/streak';
import { confirmAsync } from '@/utils/confirm';
import { formatEntryDate } from '@/utils/date';

// Only the entry id is ever passed in the route. The text is read from
// encrypted storage here and never placed in a URL or logged.
export default function JournalEntryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' && params.id ? params.id : undefined;
  const isEdit = id !== undefined;

  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [missing, setMissing] = useState(false);
  const [original, setOriginal] = useState('');
  const [text, setText] = useState('');
  // A new entry is tagged with the day shown when this screen opened (the
  // preview day while one is chosen). Worked out once, so an entry started
  // before midnight keeps that day even if it is saved after.
  const [newEntryDay] = useState(() => dayToShow(getPreviewDay(), toDateKey(new Date())));
  const [meta, setMeta] = useState<{ createdAt: number; day?: number }>(() => ({
    createdAt: Date.now(),
    day: newEntryDay,
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const ok = await isJournalAvailable();
      if (!active) return;
      setAvailable(ok);
      if (!ok || !id) {
        setLoading(false);
        return;
      }
      try {
        const entry = await getEntry(id);
        if (!active) return;
        if (entry) {
          setOriginal(entry.text);
          setText(entry.text);
          setMeta({ createdAt: entry.createdAt, day: entry.day });
        } else {
          setMissing(true);
        }
      } catch {
        if (active) setMissing(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const hasText = text.trim().length > 0;
  const unsaved = !saved && (isEdit ? text !== original : hasText);
  const canSave = available === true && !loading && !missing && hasText && !saving;

  // Covers the back button, the iOS swipe and the Android back button.
  const allowLeaving = usePreventRemove(unsaved, async ({ repeat }) => {
    const discard = await confirmAsync({
      title: 'Discard this entry?',
      cancelText: 'Keep writing',
      confirmText: 'Discard',
      destructive: true,
    });
    if (discard) repeat();
  });

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setError(false);
    try {
      if (id) {
        await updateEntry(id, text);
      } else {
        await saveEntry(text, { day: newEntryDay });
      }
      setSaved(true);
      allowLeaving();
      router.back();
    } catch {
      setError(true);
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom + STACK_SCREEN.bottomGap,
          },
        ]}
      >
        <BackButton fallback="/journal" />

        <Text style={styles.title} accessibilityRole="header">
          {isEdit ? 'Edit entry' : 'New entry'}
        </Text>
        {/* An existing entry's date is only known once it has loaded. */}
        <Text style={styles.date}>
          {isEdit && loading ? ' ' : formatEntryDate(meta.createdAt, meta.day)}
        </Text>

        {available === false && (
          <Text style={styles.notice}>Saving works on iPhone and Android only.</Text>
        )}
        {missing && <Text style={styles.notice}>This entry could not be found.</Text>}
        {error && <Text style={styles.notice}>Could not save. Please try again.</Text>}

        {/* Multiline input scrolls on its own, so long entries are never cut off. */}
        {isEdit && loading ? (
          <View style={styles.editor}>
            <Text style={styles.opening}>Opening your entry...</Text>
          </View>
        ) : (
          <TextInput
            style={styles.editor}
            value={text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
            autoFocus={!isEdit}
            editable={!loading && !missing}
            placeholder="Write what today's word stirred in you..."
            placeholderTextColor={COLORS.muted}
            accessibilityLabel="Journal entry"
          />
        )}

        <View style={styles.footer}>
          <Icon name="lock" size={JOURNAL.lockIconSize} color={COLORS.muted} />
          <Text style={styles.footerText}>Saved only on this phone</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave, busy: saving }}
          disabled={!canSave}
          style={[styles.save, !canSave && styles.disabled]}
          onPress={save}
        >
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.screenX,
  },
  title: {
    ...TYPE.title,
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  date: {
    ...TYPE.subtitle,
    marginTop: JOURNAL.subtitleGap,
    color: COLORS.blush,
  },
  notice: {
    ...TYPE.subtitle,
    marginTop: JOURNAL.noticeMarginTop,
    color: COLORS.blush,
  },
  editor: {
    ...TYPE.entryText,
    flex: 1,
    marginTop: JOURNAL_ENTRY.editorMarginTop,
    padding: JOURNAL_ENTRY.editorPadding,
    paddingTop: JOURNAL_ENTRY.editorPadding,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
  },
  opening: {
    ...TYPE.entryText,
    color: COLORS.muted,
  },
  footer: {
    marginTop: JOURNAL_ENTRY.footerMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: JOURNAL.footerGap,
  },
  footerText: {
    ...TYPE.caption,
    color: COLORS.muted,
  },
  save: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    marginTop: JOURNAL_ENTRY.saveMarginTop,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  saveText: {
    ...TYPE.button,
    color: COLORS.onAccent,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
});
