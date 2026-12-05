import { Fragment, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { SearchPill } from '@/components/SearchPill';
import { useTabBarSpace } from '@/components/TabBar';
import { BIBLE, BOX_SHADOW, COLORS, RADIUS, SPACE, TYPE_ROLES } from '@/constants/theme';
import { BIBLE_INDEX } from '@/content/bible/bible';
import {
  chapterLabel,
  isSingleChapter,
  NEW_TESTAMENT,
  OLD_TESTAMENT,
  type BookSummary,
} from '@/content/bible/navigation';
import { titleStyle } from '@/utils/titleStyle';

type Testament = 'old' | 'new';

const TESTAMENTS: { key: Testament; label: string; books: BookSummary[] }[] = [
  { key: 'old', label: 'Old Testament', books: OLD_TESTAMENT },
  { key: 'new', label: 'New Testament', books: NEW_TESTAMENT },
];

export default function BibleScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  // The title steps down and stops growing at large text, so no word breaks.
  const heading = titleStyle(useWindowDimensions().fontScale);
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

      <View style={styles.list}>
        {books.map((book, i) => {
          const chapters = chapterLabel(book.chapters);
          return (
            <Fragment key={book.id}>
              {i > 0 && <View style={styles.divider} />}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${book.name}, ${chapters}`}
                onPress={() => open(book)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <Text style={styles.bookName}>{book.name}</Text>
                <View style={styles.meta}>
                  <Text style={styles.metaText}>{chapters}</Text>
                  <Icon name="chevron" size={BIBLE.chevronSize} color={COLORS.muted} />
                </View>
              </Pressable>
            </Fragment>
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
  list: {
    marginTop: BIBLE.listMarginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  rowPressed: {
    backgroundColor: COLORS.raised,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: BIBLE.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  bookName: {
    ...TYPE_ROLES.label,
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
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
});
