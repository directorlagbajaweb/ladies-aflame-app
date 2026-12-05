import { useCallback, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { RoundArrowButton } from '@/components/RoundArrowButton';
import { useTabBarSpace } from '@/components/TabBar';
import { BLOCK, COLORS, JOURNAL, RADIUS, SPACE, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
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
import { titleStyle } from '@/utils/titleStyle';

type State =
  | { status: 'loading' }
  | { status: 'unavailable' }
  // `corrupt`: the saved list itself is damaged (offers "Start a new journal").
  | { status: 'error'; corrupt: boolean }
  | { status: 'ready'; entries: Entry[]; unreadable: number };

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  // The title steps down and stops growing at large text, so no word breaks.
  const heading = titleStyle(useWindowDimensions().fontScale);
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading' });
  // Shown when "Delete unreadable entries" or "Start a new journal" failed.
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  // The entry card being pressed, shown in the pressed (raised) colour.
  const [pressedId, setPressedId] = useState<string | null>(null);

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
            // Room for the round + button, so it never covers the last card.
            paddingBottom:
              tabBarSpace + JOURNAL.newButtonAboveBar + BLOCK.roundButton + JOURNAL.bottomGap,
          },
        ]}
      >
        <Text
        style={[heading.style, styles.title]}
        accessibilityRole="header"
        maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
      >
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
              <PillButton label={CORRUPT_LIST.retry} onPress={retry} />
              <PillButton
                label={CORRUPT_LIST.startNew}
                variant="secondary"
                onPress={confirmStartNew}
              />
            </View>
          </View>
        )}

        {state.status === 'error' && !state.corrupt && (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle} accessibilityRole="header">
              {LOAD_ERROR.title}
            </Text>
            <Text style={styles.stateBody}>{LOAD_ERROR.body}</Text>
            <View style={styles.stateButtons}>
              <PillButton label={LOAD_ERROR.button} onPress={retry} />
            </View>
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
                <View
                  key={entry.id}
                  style={[styles.card, pressedId === entry.id && styles.cardPressed]}
                >
                  <Pressable
                    style={styles.cardBody}
                    accessibilityRole="button"
                    accessibilityHint="Opens this entry for editing"
                    onPressIn={() => setPressedId(entry.id)}
                    onPressOut={() => setPressedId(null)}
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
                    style={({ pressed }) => [styles.trash, pressed && styles.trashPressed]}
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

      <View style={[styles.newButton, { bottom: tabBarSpace + JOURNAL.newButtonAboveBar }]}>
        <RoundArrowButton
          icon="plus"
          accessibilityLabel="New journal entry"
          disabled={!available}
          onPress={() => router.push('/journal-entry')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACE.screen,
  },
  title: {
    color: COLORS.text,
  },
  subtitle: {
    ...TYPE_ROLES.bodySmall,
    marginTop: JOURNAL.subtitleGap,
    color: COLORS.muted,
  },
  notice: {
    ...TYPE_ROLES.bodySmall,
    marginTop: JOURNAL.noticeMarginTop,
    color: COLORS.blush,
  },
  // Load error and unreadable-entries cards.
  stateCard: {
    marginTop: JOURNAL.listMarginTop,
    padding: JOURNAL.cardPadding,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  stateTitle: {
    ...TYPE_ROLES.h3,
    color: COLORS.text,
  },
  stateBody: {
    ...TYPE_ROLES.bodySmall,
    marginTop: JOURNAL.previewMarginTop,
    color: COLORS.muted,
  },
  actionNotice: {
    ...TYPE_ROLES.bodySmall,
    marginTop: JOURNAL.noticeMarginTop,
    color: COLORS.muted,
  },
  stateButtons: {
    marginTop: JOURNAL.cardPadding,
    alignItems: 'flex-start',
    gap: JOURNAL.cardGap,
  },
  // A text-only button with a full 44px tap area.
  textButton: {
    minHeight: TAP_TARGET,
    marginTop: JOURNAL.previewMarginTop,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  textButtonText: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
    textDecorationLine: 'underline',
  },
  empty: {
    ...TYPE_ROLES.body,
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
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cardPressed: {
    backgroundColor: COLORS.raised,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
  },
  cardDate: {
    ...TYPE_ROLES.overline,
    color: COLORS.blush,
  },
  cardText: {
    ...TYPE_ROLES.body,
    marginTop: JOURNAL.previewMarginTop,
    color: COLORS.text,
  },
  // A full 44pt tap area, pulled into the card's corner so the icon lines
  // up with the padding.
  trash: {
    width: TAP_TARGET,
    height: TAP_TARGET,
    margin: -JOURNAL.trashInset,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TAP_TARGET / 2,
  },
  trashPressed: {
    backgroundColor: COLORS.raised,
  },
  footer: {
    marginTop: JOURNAL.footerMarginTop,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: JOURNAL.footerGap,
  },
  footerText: {
    ...TYPE_ROLES.caption,
    color: COLORS.muted,
  },
  newButton: {
    position: 'absolute',
    right: SPACE.screen,
  },
});
