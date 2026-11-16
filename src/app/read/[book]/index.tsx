import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { CHAPTER_GRID, COLORS, LARGE_TEXT, SPACING, STACK_SCREEN, TYPE } from '@/constants/theme';
import { getBook, isSingleChapter, parseBook } from '@/content/bible/navigation';

// Chapter list for one book. The route carries only the book id.
export default function ChapterListScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const params = useLocalSearchParams<{ book: string }>();
  const id = parseBook(params.book);

  if (id && isSingleChapter(id)) {
    return <Redirect href={{ pathname: '/read/[book]/[chapter]', params: { book: id, chapter: '1' } }} />;
  }

  const book = id ? getBook(id) : null;
  // Fewer, wider cells with large text, so the numbers fit.
  const largeText = fontScale >= LARGE_TEXT.stackButtonsAt;
  const columns = !largeText
    ? CHAPTER_GRID.columns
    : (book?.chapters ?? 0) >= 100
      ? CHAPTER_GRID.largeTextColumnsThreeDigits
      : CHAPTER_GRID.largeTextColumns;
  const cell = Math.max(
    CHAPTER_GRID.minCell,
    Math.floor((width - SPACING.screenX * 2 - CHAPTER_GRID.gap * (columns - 1)) / columns)
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
      ]}
    >
      <BackButton fallback="/bible" />
      <Text style={styles.title} accessibilityRole="header">
        {book ? book.name : 'Chapter not found'}
      </Text>

      {book && (
        <View style={styles.grid}>
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${book.name} chapter ${n}`}
              onPress={() =>
                router.push({
                  pathname: '/read/[book]/[chapter]',
                  params: { book: book.id, chapter: String(n) },
                })
              }
              style={[styles.cell, { width: cell, minHeight: cell }]}
            >
              <Text style={styles.number}>{n}</Text>
            </Pressable>
          ))}
        </View>
      )}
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
  title: {
    ...TYPE.title,
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  grid: {
    marginTop: CHAPTER_GRID.marginTop,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CHAPTER_GRID.gap,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CHAPTER_GRID.radius,
    backgroundColor: COLORS.surface,
  },
  number: {
    ...TYPE.chapterNumber,
    color: COLORS.text,
  },
});
