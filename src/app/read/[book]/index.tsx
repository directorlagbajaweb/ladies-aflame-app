import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenHeader } from '@/components/ScreenHeader';
import {
  CHAPTER_GRID,
  COLORS,
  LARGE_TEXT,
  RADIUS,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { getBook, isSingleChapter, parseBook } from '@/content/bible/navigation';

// Chapter grid for one book. The route carries only the book id.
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
    Math.floor((width - SPACE.screen * 2 - CHAPTER_GRID.gap * (columns - 1)) / columns)
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      <ScreenHeader title={book ? book.name : 'Chapter not found'} fallback="/bible" />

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
              style={({ pressed }) => [
                styles.cell,
                { width: cell, minHeight: cell },
                pressed && styles.cellPressed,
              ]}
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
  grid: {
    marginTop: STACK_SCREEN.contentTop,
    paddingHorizontal: SPACE.screen,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CHAPTER_GRID.gap,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cellPressed: {
    backgroundColor: COLORS.raised,
  },
  number: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
  },
});
