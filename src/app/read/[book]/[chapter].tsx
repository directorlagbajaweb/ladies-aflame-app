import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import {
  BUTTON,
  COLORS,
  GLASS,
  LARGE_TEXT,
  RADIUS,
  READER,
  SPACING,
  STACK_SCREEN,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import { loadBook, type BibleBook } from '@/content/bible/bible';
import {
  chapterTitle,
  nextChapter,
  parseChapterRef,
  parseVerseRange,
  previousChapter,
  verseBlocks,
  type ChapterRef,
  type VerseRange,
} from '@/content/bible/navigation';
import { saveLastChapter } from '@/services/lastChapter';

type Load = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; book: BibleBook };

// One chapter. The route carries only the book id, chapter number, an optional
// verse (from search and the Read screen) and an optional end verse (from the
// Read screen's passages); the text comes from the book file, loaded the first
// time the book is opened.
export default function ReadingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    book: string;
    chapter: string;
    verse?: string;
    end?: string;
  }>();
  const ref = parseChapterRef(params.book, params.chapter);
  const range = ref ? parseVerseRange(ref, params.verse, params.end) : null;

  // Opening at a verse: scroll once both the chapter and the highlighted
  // block (which starts at the first verse) are laid out.
  const scroll = useRef<ScrollViewInstance>(null);
  const chapterY = useRef<number | null>(null);
  const verseY = useRef<number | null>(null);
  const scrolled = useRef(false);
  const scrollToVerse = () => {
    if (scrolled.current || chapterY.current === null || verseY.current === null) return;
    scrolled.current = true;
    const y = chapterY.current + verseY.current - READER.verseScrollOffset;
    scroll.current?.scrollTo({ y: Math.max(0, y), animated: false });
  };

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

  // Home's "Continue in the Bible" card opens the last chapter that opened.
  const chapterNumber = ref?.chapter;
  const opened = load.status === 'ready';
  useEffect(() => {
    if (opened && bookId && chapterNumber) {
      saveLastChapter({ book: bookId, chapter: chapterNumber }).catch(() => {});
    }
  }, [opened, bookId, chapterNumber]);

  const previous = ref && previousChapter(ref);
  const next = ref && nextChapter(ref);
  // With large text, Previous and Next stack instead of sitting side by side.
  const stacked = useWindowDimensions().fontScale >= LARGE_TEXT.stackButtonsAt;

  return (
    <ScrollView
      ref={scroll}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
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

      {ref && load.status === 'ready' && (
        <Chapter
          book={load.book}
          chapter={ref.chapter}
          range={range}
          onChapterLayout={(y) => {
            chapterY.current = y;
            scrollToVerse();
          }}
          onVerseLayout={(y) => {
            verseY.current = y;
            scrollToVerse();
          }}
        />
      )}

      {ref && load.status === 'ready' && (previous || next) && (
        <View style={[styles.nav, stacked && styles.navStacked]}>
          {previous ? (
            <NavButton
              direction="previous"
              target={previous}
              stacked={stacked}
              onPress={() => go(previous)}
            />
          ) : (
            !stacked && <View style={styles.navSpacer} />
          )}
          {next ? (
            <NavButton direction="next" target={next} stacked={stacked} onPress={() => go(next)} />
          ) : (
            !stacked && <View style={styles.navSpacer} />
          )}
        </View>
      )}
    </ScrollView>
  );
}

type ChapterProps = {
  book: BibleBook;
  chapter: number;
  /** Verses to highlight as one block, scrolled to its first verse. */
  range: VerseRange | null;
  onChapterLayout: (y: number) => void;
  onVerseLayout: (y: number) => void;
};

function Chapter({ book, chapter, range, onChapterLayout, onVerseLayout }: ChapterProps) {
  const verses = book.chapters[chapter - 1] ?? [];
  const title = book.titles?.[String(chapter)];
  const headings = book.headings?.[String(chapter)] ?? {};
  // Closing notes after Romans–Hebrews (book.subscription) are hidden for now.

  // A heading stays outside the highlight when it comes before its first verse.
  const renderVerses = (numbers: number[], skipFirstHeading: boolean) =>
    numbers.map((n, i) => {
      const heading = skipFirstHeading && i === 0 ? undefined : headings[String(n)];
      return (
        <Fragment key={n}>
          {heading && <Text style={styles.heading}>{heading}</Text>}
          {/* Selectable so it can be copied; no line limit, so never cut off. */}
          <Text selectable style={styles.verse}>
            <Text style={styles.verseNumber}>{n} </Text>
            {verses[n - 1]}
          </Text>
        </Fragment>
      );
    });

  return (
    <View style={styles.chapter} onLayout={(e) => onChapterLayout(e.nativeEvent.layout.y)}>
      {title && <Text style={styles.psalmTitle}>{title}</Text>}
      {verseBlocks(verses.length, range).map((block) => {
        if (!block.highlighted) {
          return <Fragment key={block.verses[0]}>{renderVerses(block.verses, false)}</Fragment>;
        }
        const firstHeading = headings[String(block.verses[0])];
        return (
          <Fragment key={block.verses[0]}>
            {firstHeading && <Text style={styles.heading}>{firstHeading}</Text>}
            <View
              style={styles.highlight}
              onLayout={(e) => onVerseLayout(e.nativeEvent.layout.y)}
            >
              {renderVerses(block.verses, true)}
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

function NavButton({
  direction,
  target,
  stacked,
  onPress,
}: {
  direction: 'previous' | 'next';
  target: ChapterRef;
  stacked: boolean;
  onPress: () => void;
}) {
  const isNext = direction === 'next';
  const label = isNext ? 'Next' : 'Previous';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} chapter, ${chapterTitle(target)}`}
      onPress={onPress}
      style={[styles.navButton, !stacked && styles.navButtonInRow]}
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
    marginTop: STACK_SCREEN.titleGap,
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
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: SPACING.screenX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
  },
  retryText: {
    ...TYPE.button,
    color: COLORS.onAccent,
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
    color: COLORS.blush,
  },
  // Padding pushed outwards with negative margins, so the text stays in line.
  // The verses inside keep the chapter's spacing between them.
  highlight: {
    gap: READER.verseGap,
    marginHorizontal: -READER.highlightPadX,
    marginVertical: -READER.highlightPadY,
    paddingHorizontal: READER.highlightPadX,
    paddingVertical: READER.highlightPadY,
    borderRadius: READER.highlightRadius,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: READER.highlightFill,
  },
  verse: {
    ...TYPE.readerVerse,
    color: COLORS.text,
  },
  verseNumber: {
    ...TYPE.readerVerseNumber,
    color: COLORS.blush,
  },
  nav: {
    marginTop: READER.navMarginTop,
    flexDirection: 'row',
    gap: READER.navGap,
  },
  navStacked: {
    flexDirection: 'column',
  },
  navSpacer: {
    flex: 1,
  },
  navButtonInRow: {
    flex: 1,
  },
  navButton: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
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
    flexShrink: 1,
    color: WHITE_ALPHA.tagText,
  },
});
