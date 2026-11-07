import { Fragment, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import { COLORS, GLASS, RADIUS, READER, SPACING, TYPE, WHITE_ALPHA } from '@/constants/theme';
import { loadBook, type BibleBook } from '@/content/bible/bible';
import {
  chapterTitle,
  nextChapter,
  parseChapterRef,
  previousChapter,
  type ChapterRef,
} from '@/content/bible/navigation';

type Load = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; book: BibleBook };

// One chapter. The route carries only the book id and chapter number; the text
// comes from the book file, loaded the first time the book is opened.
export default function ReadingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ book: string; chapter: string }>();
  const ref = parseChapterRef(params.book, params.chapter);

  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const bookId = ref?.book;

  useEffect(() => {
    if (!bookId) return;
    let active = true;
    setLoad({ status: 'loading' });
    loadBook(bookId).then(
      (book) => active && setLoad({ status: 'ready', book }),
      () => active && setLoad({ status: 'failed' })
    );
    return () => {
      active = false;
    };
  }, [bookId, attempt]);

  // Previous / Next replace this screen, so a new chapter always opens at the
  // top and Back still returns to where reading started.
  const go = (to: ChapterRef) =>
    router.replace({
      pathname: '/read/[book]/[chapter]',
      params: { book: to.book, chapter: String(to.chapter) },
    });

  const previous = ref && previousChapter(ref);
  const next = ref && nextChapter(ref);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + READER.bottomGap },
      ]}
    >
      <BackButton fallback="/bible" />
      <Text style={styles.title} accessibilityRole="header">
        {ref ? chapterTitle(ref) : 'Chapter not found'}
      </Text>

      {ref && load.status === 'loading' && <Text style={styles.status}>Opening...</Text>}

      {ref && load.status === 'failed' && (
        <View style={styles.failed}>
          <Text style={styles.status}>Couldn&apos;t open this book.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAttempt((n) => n + 1)}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      )}

      {ref && load.status === 'ready' && <Chapter book={load.book} chapter={ref.chapter} />}

      {ref && load.status === 'ready' && (previous || next) && (
        <View style={styles.nav}>
          {previous ? (
            <NavButton direction="previous" target={previous} onPress={() => go(previous)} />
          ) : (
            <View style={styles.navSpacer} />
          )}
          {next ? (
            <NavButton direction="next" target={next} onPress={() => go(next)} />
          ) : (
            <View style={styles.navSpacer} />
          )}
        </View>
      )}
    </ScrollView>
  );
}

function Chapter({ book, chapter }: { book: BibleBook; chapter: number }) {
  const verses = book.chapters[chapter - 1] ?? [];
  const title = book.titles?.[String(chapter)];
  const headings = book.headings?.[String(chapter)] ?? {};
  // Closing notes after Romans–Hebrews (book.subscription) are hidden for now.

  return (
    <View style={styles.chapter}>
      {title && <Text style={styles.psalmTitle}>{title}</Text>}
      {verses.map((text, i) => {
        const n = i + 1;
        const heading = headings[String(n)];
        return (
          <Fragment key={n}>
            {heading && <Text style={styles.heading}>{heading}</Text>}
            {/* Selectable so it can be copied; no line limit, so never cut off. */}
            <Text selectable style={styles.verse}>
              <Text style={styles.verseNumber}>{n} </Text>
              {text}
            </Text>
          </Fragment>
        );
      })}
    </View>
  );
}

function NavButton({
  direction,
  target,
  onPress,
}: {
  direction: 'previous' | 'next';
  target: ChapterRef;
  onPress: () => void;
}) {
  const isNext = direction === 'next';
  const label = isNext ? 'Next' : 'Previous';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} chapter, ${chapterTitle(target)}`}
      onPress={onPress}
      style={styles.navButton}
    >
      {!isNext && <Icon name="back" size={READER.navIconSize} color={COLORS.text} />}
      <Text style={styles.navText}>{label}</Text>
      {isNext && <Icon name="chevron" size={READER.navIconSize} color={COLORS.text} />}
    </Pressable>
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
  status: {
    ...TYPE.body,
    marginTop: READER.contentMarginTop,
    color: COLORS.muted,
  },
  failed: {
    alignItems: 'flex-start',
  },
  retry: {
    marginTop: READER.navGap,
    height: READER.navButtonHeight,
    paddingHorizontal: SPACING.screenX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
  },
  retryText: {
    ...TYPE.button,
    color: COLORS.onWhite,
  },
  chapter: {
    marginTop: READER.contentMarginTop,
    gap: READER.verseGap,
  },
  psalmTitle: {
    ...TYPE.psalmTitle,
    marginBottom: READER.titleGap - READER.verseGap,
    color: COLORS.muted,
  },
  heading: {
    ...TYPE.scriptureHeading,
    marginTop: READER.headingMarginTop,
    marginBottom: READER.headingGap - READER.verseGap,
    color: COLORS.gold,
  },
  verse: {
    ...TYPE.readerVerse,
    color: COLORS.text,
  },
  verseNumber: {
    ...TYPE.readerVerseNumber,
    color: COLORS.gold,
  },
  nav: {
    marginTop: READER.navMarginTop,
    flexDirection: 'row',
    gap: READER.navGap,
  },
  navSpacer: {
    flex: 1,
  },
  navButton: {
    flex: 1,
    height: READER.navButtonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: READER.navGap / 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  navText: {
    ...TYPE.button,
    color: WHITE_ALPHA.tagText,
  },
});
