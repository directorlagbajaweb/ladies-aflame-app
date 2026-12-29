import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { SavedList } from '@/components/SavedList';
import { SearchPill } from '@/components/SearchPill';
import { useTabBarSpace } from '@/components/TabBar';
import { VerseBookmark } from '@/components/VerseBookmark';
import { BIBLE, BOX_SHADOW, COLORS, RADIUS, SAVED_LIST, SPACE, TYPE_ROLES, WHITE_CARD } from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import { bookCardWidth, bookGridColumns, bookNameMaxScale } from '@/content/bible/bookGrid';
import {
  chapterLabel,
  isSingleChapter,
  NEW_TESTAMENT,
  OLD_TESTAMENT,
  type BookSummary,
} from '@/content/bible/navigation';
import { useSavedVerses } from '@/hooks/useSaved';
import { verseKey, verseReference } from '@/services/savedVerses';
import { titleStyle } from '@/utils/titleStyle';

type Testament = 'old' | 'new';

const TESTAMENTS: { key: Testament; label: string; books: BookSummary[] }[] = [
  { key: 'old', label: 'Old Testament', books: OLD_TESTAMENT },
  { key: 'new', label: 'New Testament', books: NEW_TESTAMENT },
];

export default function BibleScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const { width, fontScale } = useWindowDimensions();
  // The title steps down and stops growing at large text, so no word breaks.
  const heading = titleStyle(fontScale);
  const columns = bookGridColumns({
    width,
    fontScale,
    screenPadding: SPACE.screen,
    gap: BIBLE.gridGap,
    cardPadding: BIBLE.cardPadding,
  });
  const cardWidth = bookCardWidth(width, columns, SPACE.screen, BIBLE.gridGap);
  // Book names stop growing where "Thessalonians" would no longer fit a card.
  const nameMaxScale = bookNameMaxScale(cardWidth - 2 * BIBLE.cardPadding);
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
      <Text
        style={[heading.style, styles.title]}
        accessibilityRole="header"
        maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
      >
        Holy Bible
      </Text>
      <Text style={styles.subtitle}>{BIBLE_INDEX.name}</Text>

      <View style={styles.search}>
        <SearchPill label="Search the Bible" onPress={() => router.push('/search')} />
      </View>

      <SavedVerses />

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
              style={({ pressed }) => [
                styles.pill,
                pressed && !selected && styles.pillPressed,
                selected && styles.pillSelected,
              ]}
            >
              <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* White book cards, two to a row (one at large text or on narrow phones). */}
      <View style={styles.grid}>
        {books.map((book) => {
          const chapters = chapterLabel(book.chapters);
          return (
            <Pressable
              key={book.id}
              accessibilityRole="button"
              accessibilityLabel={`${book.name}, ${chapters}`}
              onPress={() => open(book)}
              style={({ pressed }) => [
                styles.card,
                { width: cardWidth },
                pressed && styles.cardPressed,
              ]}
            >
              <Text style={styles.bookName} maxFontSizeMultiplier={nameMaxScale}>
                {book.name}
              </Text>
              <Text style={styles.chapters}>{chapters}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

/** Verses saved in the reader, newest first; each opens its chapter there. Nothing until one is saved. */
function SavedVerses() {
  const router = useRouter();
  const { items: verses, setSaved } = useSavedVerses();
  if (!verses?.length) return null;
  return (
    <SavedList
      title="Saved Verses"
      style={styles.saved}
      rows={verses.map((v) => ({
        key: verseKey(v),
        title: verseReference(v),
        line: v.text,
        maxLines: 2,
        onPress: () =>
          router.push({
            pathname: '/read/[book]/[chapter]',
            params: { book: v.book, chapter: String(v.chapter), verse: String(v.verse) },
          }),
        action: <VerseBookmark verse={v} saved onChange={setSaved} style={styles.savedBookmark} />,
      }))}
    />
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
    marginTop: BIBLE.subtitleGap,
    color: COLORS.muted,
  },
  search: {
    marginTop: BIBLE.searchMarginTop,
  },
  saved: {
    marginTop: SAVED_LIST.sectionMarginTop,
    marginBottom: SAVED_LIST.marginTop,
  },
  savedBookmark: {
    marginRight: SAVED_LIST.gap,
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
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  pillPressed: {
    backgroundColor: COLORS.raised,
  },
  pillSelected: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
    boxShadow: BOX_SHADOW.accentGlow,
  },
  pillText: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
  },
  pillTextSelected: {
    color: COLORS.onAccent,
  },
  grid: {
    marginTop: BIBLE.gridMarginTop,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: BIBLE.gridGap,
  },
  // Cards in a row stretch to the tallest, so their tops and bottoms line up.
  card: {
    ...WHITE_CARD,
    minHeight: BIBLE.cardMinHeight,
    padding: BIBLE.cardPadding,
    justifyContent: 'center',
    gap: BIBLE.cardTextGap,
  },
  cardPressed: {
    backgroundColor: COLORS.whitePressed,
  },
  bookName: {
    ...TYPE_ROLES.h4,
    color: COLORS.ink,
  },
  chapters: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.inkMuted,
  },
});
