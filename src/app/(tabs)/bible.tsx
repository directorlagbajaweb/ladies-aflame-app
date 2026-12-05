import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useTabBarSpace } from '@/components/GlassTabBar';
import { Icon } from '@/components/Icon';
import { BIBLE, COLORS, GLASS, RADIUS, SPACING, TYPE, WHITE_ALPHA } from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import {
  chapterLabel,
  isSingleChapter,
  NEW_TESTAMENT,
  OLD_TESTAMENT,
  type BookSummary,
} from '@/content/bible/navigation';

type Testament = 'old' | 'new';

const TESTAMENTS: { key: Testament; label: string; books: BookSummary[] }[] = [
  { key: 'old', label: 'Old Testament', books: OLD_TESTAMENT },
  { key: 'new', label: 'New Testament', books: NEW_TESTAMENT },
];

// The search button is 42px; this brings its tap area to 44px.
const SEARCH_HIT_SLOP = (44 - BIBLE.searchButton) / 2;

export default function BibleScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [testament, setTestament] = useState<Testament>('old');
  const books = TESTAMENTS.find((t) => t.key === testament)!.books;

  const open = (book: BookSummary) =>
    isSingleChapter(book.id)
      ? router.push({ pathname: '/read/[book]/[chapter]', params: { book: book.id, chapter: '1' } })
      : router.push({ pathname: '/read/[book]', params: { book: book.id } });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + BIBLE.screenPaddingTop,
          paddingBottom: tabBarSpace + BIBLE.bottomGap,
        },
      ]}
    >
      <View style={styles.titleRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} accessibilityRole="header">
            Holy Bible
          </Text>
          <Text style={styles.subtitle}>{BIBLE_INDEX.name}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search the Bible"
          hitSlop={SEARCH_HIT_SLOP}
          style={styles.searchButton}
          onPress={() => router.push('/search')}
        >
          <Icon name="search" size={BIBLE.searchIconSize} color={COLORS.text} />
        </Pressable>
      </View>

      <View style={styles.toggle} accessibilityRole="tablist">
        {TESTAMENTS.map((t) => {
          const selected = t.key === testament;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected }}
              onPress={() => setTestament(t.key)}
              style={[styles.pill, selected && styles.pillSelected]}
            >
              <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.list}>
        {books.map((book, i) => {
          const chapters = chapterLabel(book.chapters);
          return (
            <Pressable
              key={book.id}
              accessibilityRole="button"
              accessibilityLabel={`${book.name}, ${chapters}`}
              onPress={() => open(book)}
              style={[styles.row, i < books.length - 1 && styles.rowDivider]}
            >
              <Text style={styles.bookName}>{book.name}</Text>
              <View style={styles.meta}>
                <Text style={styles.metaText}>{chapters}</Text>
                <Icon name="chevron" size={BIBLE.chevronSize} color={COLORS.muted} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: BIBLE.metaGap,
  },
  titleBlock: {
    flexShrink: 1,
  },
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
  subtitle: {
    ...TYPE.subtitle,
    marginTop: BIBLE.subtitleGap,
    color: COLORS.muted,
  },
  searchButton: {
    width: BIBLE.searchButton,
    height: BIBLE.searchButton,
    borderRadius: BIBLE.searchButton / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: WHITE_ALPHA.faintBorder,
    backgroundColor: COLORS.surface,
  },
  toggle: {
    marginTop: BIBLE.toggleMarginTop,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: BIBLE.toggleGap,
  },
  pill: {
    minHeight: BIBLE.toggleHeight,
    maxWidth: '100%',
    paddingHorizontal: BIBLE.togglePaddingX,
    paddingVertical: BIBLE.togglePaddingY,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  pillSelected: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
  },
  pillText: {
    ...TYPE.toggle,
    color: WHITE_ALPHA.tagText,
  },
  pillTextSelected: {
    color: COLORS.onAccent,
  },
  list: {
    marginTop: BIBLE.listMarginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  // With large text the chapter count wraps under the book name.
  row: {
    minHeight: BIBLE.rowHeight,
    paddingHorizontal: BIBLE.rowPaddingX,
    paddingVertical: BIBLE.rowPaddingY,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: BIBLE.metaGap,
  },
  rowDivider: {
    borderBottomWidth: BIBLE.divider,
    borderBottomColor: COLORS.border,
  },
  bookName: {
    ...TYPE.bookName,
    flexShrink: 1,
    // Lets a name longer than the row break onto two lines, as on a phone.
    minWidth: 0,
    color: COLORS.text,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BIBLE.metaGap,
  },
  metaText: {
    ...TYPE.subtitle,
    color: COLORS.muted,
  },
});
