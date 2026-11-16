import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import {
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
import { deleteEntry, getAllEntries, isJournalAvailable, type Entry } from '@/services/storage';
import { confirmAsync } from '@/utils/confirm';
import { formatEntryDate } from '@/utils/date';

// Trash button is 28px; this brings its tap area to 44px.
const TRASH_HIT_SLOP = (44 - JOURNAL.trashButton) / 2;

type State =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; entries: Entry[] };

const countLabel = (n: number) =>
  n === 0 ? 'No reflections yet' : n === 1 ? '1 reflection' : `${n} reflections`;

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    if (!(await isJournalAvailable())) {
      setState({ status: 'unavailable' });
      return;
    }
    try {
      const entries = await getAllEntries();
      setState({ status: 'ready', entries: [...entries].reverse() }); // newest first
    } catch {
      setState({ status: 'ready', entries: [] });
    }
  }, []);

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

  const available = state.status !== 'unavailable';
  const entries = state.status === 'ready' ? state.entries : [];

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
        <Text style={styles.subtitle}>
          {state.status === 'ready' ? countLabel(entries.length) : ' '}
        </Text>

        {!available && (
          <Text style={styles.notice}>Saving works on iPhone and Android only.</Text>
        )}

        {state.status !== 'loading' && entries.length === 0 && (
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
    color: COLORS.gold,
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
    color: COLORS.gold,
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
