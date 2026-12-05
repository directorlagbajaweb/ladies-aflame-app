import { useCallback, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import {
  BUTTON,
  COLORS,
  DISABLED_OPACITY,
  GLASS,
  JOURNAL,
  RADIUS,
  SHADOW,
  SPACING,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import {
  CORRUPT_LIST,
  countLabel,
  DELETE_UNREADABLE,
  LOAD_ERROR,
  LOADING_LABEL,
  showCountLine,
  START_NEW,
  unreadableNotice,
} from '@/content/journalMessages';
import {
  CorruptJournalError,
  deleteEntry,
  deleteUnreadableEntries,
  isJournalAvailable,
  loadJournal,
  startNewJournal,
  type Entry,
} from '@/services/storage';
import { confirmAsync } from '@/utils/confirm';
import { formatEntryDate } from '@/utils/date';

// Trash button is 28px; this brings its tap area to 44px.
const TRASH_HIT_SLOP = (44 - JOURNAL.trashButton) / 2;

type State =
  | { status: 'loading' }
  | { status: 'unavailable' }
  // `corrupt`: the saved list itself is damaged (offers "Start a new journal").
  | { status: 'error'; corrupt: boolean }
  | { status: 'ready'; entries: Entry[]; unreadable: number };

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading' });
  // Shown when "Delete unreadable entries" or "Start a new journal" failed.
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showActionNotice = (message: string) => {
    setActionNotice(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  // Only the first load shows "Loading..."; later reloads (on coming back to
  // the tab) keep the current list until the new one is ready.
  const load = useCallback(async () => {
    if (!(await isJournalAvailable())) {
      setState({ status: 'unavailable' });
      return;
    }
    try {
      const { entries, unreadable } = await loadJournal();
      setState({ status: 'ready', entries: [...entries].reverse(), unreadable }); // newest first
    } catch (error) {
      // Storage itself failed: say so, rather than showing an empty journal.
      setState({ status: 'error', corrupt: error instanceof CorruptJournalError });
    }
  }, []);

  const retry = () => {
    setState({ status: 'loading' });
    load();
  };

  // Reload whenever the tab comes into view, e.g. after saving an entry.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const confirmDelete = async (entry: Entry) => {
    const ok = await confirmAsync({
      title: 'Delete this entry?',
      cancelText: 'Cancel',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteEntry(entry.id);
    } finally {
      load();
    }
  };

  const confirmDeleteUnreadable = async () => {
    const ok = await confirmAsync({
      title: DELETE_UNREADABLE.confirmTitle,
      message: DELETE_UNREADABLE.confirmBody,
      cancelText: DELETE_UNREADABLE.cancel,
      confirmText: DELETE_UNREADABLE.confirm,
      destructive: true,
    });
    if (!ok) return;
    setActionNotice(null);
    try {
      await deleteUnreadableEntries();
    } catch {
      // Nothing was deleted (e.g. the key couldn't be read).
      showActionNotice(DELETE_UNREADABLE.failed);
    } finally {
      load();
    }
  };

  const confirmStartNew = async () => {
    const ok = await confirmAsync({
      title: START_NEW.confirmTitle,
      message: START_NEW.confirmBody,
      cancelText: START_NEW.cancel,
      confirmText: START_NEW.confirm,
      destructive: true,
    });
    if (!ok) return;
    setActionNotice(null);
    try {
      // Backs up the damaged list first; if that fails, nothing changes.
      await startNewJournal();
    } catch {
      showActionNotice(START_NEW.failed);
    } finally {
      load();
    }
  };

  const available = state.status !== 'unavailable';
  const entries = state.status === 'ready' ? state.entries : [];
  const notice = state.status === 'ready' ? unreadableNotice(state.unreadable, entries.length) : null;
  const subtitle =
    state.status === 'loading'
      ? LOADING_LABEL
      : state.status === 'ready' && showCountLine(entries.length, state.unreadable)
        ? countLabel(entries.length)
        : ' ';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + JOURNAL.screenPaddingTop,
            paddingBottom: tabBarSpace + JOURNAL.bottomGap,
          },
        ]}
      >
        <Text style={styles.title} accessibilityRole="header">
          My Journal
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {!available && (
          <Text style={styles.notice}>Saving works on iPhone and Android only.</Text>
        )}

        {actionNotice && <Text style={styles.actionNotice}>{actionNotice}</Text>}

        {state.status === 'error' && state.corrupt && (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle} accessibilityRole="header">
              {CORRUPT_LIST.title}
            </Text>
            <Text style={styles.stateBody}>{CORRUPT_LIST.body}</Text>
            <View style={styles.stateButtons}>
              <Pressable
                accessibilityRole="button"
                style={[styles.retryButton, styles.inGroup]}
                onPress={retry}
              >
                <Text style={styles.retryText}>{CORRUPT_LIST.retry}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.retryButton, styles.inGroup, styles.secondaryButton]}
                onPress={confirmStartNew}
              >
                <Text style={[styles.retryText, styles.secondaryText]}>
                  {CORRUPT_LIST.startNew}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {state.status === 'error' && !state.corrupt && (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle} accessibilityRole="header">
              {LOAD_ERROR.title}
            </Text>
            <Text style={styles.stateBody}>{LOAD_ERROR.body}</Text>
            <Pressable accessibilityRole="button" style={styles.retryButton} onPress={retry}>
              <Text style={styles.retryText}>{LOAD_ERROR.button}</Text>
            </Pressable>
          </View>
        )}

        {notice && (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle} accessibilityRole="header">
              {notice.title}
            </Text>
            <Text style={styles.stateBody}>{notice.body}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={DELETE_UNREADABLE.button}
              style={styles.textButton}
              onPress={confirmDeleteUnreadable}
            >
              <Text style={styles.textButtonText}>{DELETE_UNREADABLE.button}</Text>
            </Pressable>
          </View>
        )}

        {state.status === 'ready' && entries.length === 0 && !notice && (
          <Text style={styles.empty}>Your reflections will appear here.</Text>
        )}

        {entries.length > 0 && (
          <View style={styles.list}>
            {entries.map((entry) => {
              const date = formatEntryDate(entry.createdAt, entry.day);
              return (
                <View key={entry.id} style={styles.card}>
                  <Pressable
                    style={styles.cardBody}
                    accessibilityRole="button"
                    accessibilityHint="Opens this entry for editing"
                    onPress={() =>
                      router.push({ pathname: '/journal-entry', params: { id: entry.id } })
                    }
                  >
                    <Text style={styles.cardDate}>{date}</Text>
                    <Text style={styles.cardText} numberOfLines={JOURNAL.previewLines}>
                      {entry.text}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete entry from ${date}`}
                    hitSlop={TRASH_HIT_SLOP}
                    style={styles.trash}
                    onPress={() => confirmDelete(entry)}
                  >
                    <Icon name="trash" size={JOURNAL.trashIconSize} color={COLORS.muted} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.footer}>
          <Icon name="lock" size={JOURNAL.lockIconSize} color={COLORS.muted} />
          <Text style={styles.footerText}>Saved only on this phone</Text>
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New journal entry"
        accessibilityState={{ disabled: !available }}
        disabled={!available}
        style={[
          styles.newButton,
          { bottom: tabBarSpace + JOURNAL.newButtonAboveBar },
          !available && styles.disabled,
        ]}
        onPress={() => router.push('/journal-entry')}
      >
        <Icon name="plus" size={JOURNAL.plusIconSize} color={COLORS.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACING.screenX,
  },
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
  subtitle: {
    ...TYPE.subtitle,
    marginTop: JOURNAL.subtitleGap,
    color: COLORS.muted,
  },
  notice: {
    ...TYPE.subtitle,
    marginTop: JOURNAL.noticeMarginTop,
    color: COLORS.blush,
  },
  // Load error and unreadable-entries cards.
  stateCard: {
    marginTop: JOURNAL.listMarginTop,
    padding: JOURNAL.cardPadding,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  stateTitle: {
    ...TYPE.sectionHeading,
    color: COLORS.text,
  },
  stateBody: {
    ...TYPE.aboutBody,
    marginTop: JOURNAL.previewMarginTop,
    color: COLORS.muted,
  },
  actionNotice: {
    ...TYPE.subtitle,
    marginTop: JOURNAL.noticeMarginTop,
    color: COLORS.muted,
  },
  stateButtons: {
    marginTop: JOURNAL.cardPadding,
    alignItems: 'flex-start',
    gap: JOURNAL.cardGap,
  },
  inGroup: {
    marginTop: 0,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  secondaryText: {
    color: COLORS.text,
  },
  retryButton: {
    minHeight: BUTTON.height,
    marginTop: JOURNAL.cardPadding,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: SPACING.screenX,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
  },
  retryText: {
    ...TYPE.button,
    color: COLORS.onAccent,
  },
  // A text-only button with a full 44px tap area.
  textButton: {
    minHeight: 44,
    marginTop: JOURNAL.previewMarginTop,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  textButtonText: {
    ...TYPE.button,
    textAlign: 'left',
    color: COLORS.text,
    textDecorationLine: 'underline',
  },
  empty: {
    ...TYPE.body,
    marginTop: JOURNAL.listMarginTop,
    color: COLORS.muted,
  },
  list: {
    marginTop: JOURNAL.listMarginTop,
    gap: JOURNAL.cardGap,
  },
  card: {
    minHeight: JOURNAL.cardMinHeight,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: JOURNAL.cardInnerGap,
    padding: JOURNAL.cardPadding,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.faintBorder,
    backgroundColor: COLORS.surface,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
  },
  cardDate: {
    ...TYPE.entryDate,
    color: COLORS.blush,
  },
  cardText: {
    ...TYPE.entryText,
    marginTop: JOURNAL.previewMarginTop,
    color: COLORS.text,
  },
  trash: {
    width: JOURNAL.trashButton,
    height: JOURNAL.trashButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: JOURNAL.footerMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: JOURNAL.footerGap,
  },
  footerText: {
    ...TYPE.caption,
    color: COLORS.muted,
  },
  newButton: {
    position: 'absolute',
    right: JOURNAL.newButtonRight,
    width: JOURNAL.newButton,
    height: JOURNAL.newButton,
    borderRadius: JOURNAL.newButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
    ...SHADOW.floatingButton,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
});
