import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { PillButton } from '@/components/PillButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { VerseBookmark } from '@/components/VerseBookmark';
import {
  COLORS,
  LARGE_TEXT,
  RADIUS,
  READER,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { loadBook, type BibleBook, type BookId } from '@/content/bible/bible';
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
import { useSavedVerses } from '@/hooks/useSaved';
import { saveLastChapter } from '@/services/lastChapter';
import { verseKey } from '@/services/savedVerses';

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
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      <ScreenHeader title={ref ? chapterTitle(ref) : 'Chapter not found'} fallback="/bible" />
      <View style={styles.content}>

      {ref && load.status === 'loading' && <Text style={styles.status}>Opening...</Text>}

      {ref && load.status === 'failed' && (
        <View style={styles.failed}>
          <Text style={styles.status}>Couldn&apos;t open this book.</Text>
          <PillButton
            label="Try again"
            onPress={() => setAttempt((n) => n + 1)}
            style={styles.retry}
          />
        </View>
      )}

      {ref && load.status === 'ready' && (
        <Chapter
          book={load.book}
          bookId={ref.book}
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
      </View>
    </ScrollView>
  );
}

type ChapterProps = {
  book: BibleBook;
  bookId: BookId;
  chapter: number;
  /** Verses to highlight as one block, scrolled to its first verse. */
  range: VerseRange | null;
  onChapterLayout: (y: number) => void;
  onVerseLayout: (y: number) => void;
};

function Chapter({ book, bookId, chapter, range, onChapterLayout, onVerseLayout }: ChapterProps) {
  const verses = book.chapters[chapter - 1] ?? [];
  const title = book.titles?.[String(chapter)];
  const headings = book.headings?.[String(chapter)] ?? {};
  const { items: savedVerses, setSaved } = useSavedVerses();
  const saved = new Set(savedVerses?.map(verseKey));
  // Closing notes after Romans–Hebrews (book.subscription) are hidden for now.

  // A heading stays outside the highlight when it comes before its first verse.
  const renderVerses = (numbers: number[], skipFirstHeading: boolean) =>
    numbers.map((n, i) => {
      const heading = skipFirstHeading && i === 0 ? undefined : headings[String(n)];
      return (
        <Fragment key={n}>
          {heading && <Text style={styles.heading}>{heading}</Text>}
          {/* Selectable so it can be copied; no line limit, so never cut off. */}
          <View style={styles.verseRow}>
            <Text selectable style={styles.verse}>
              <Text style={styles.verseNumber}>{n} </Text>
              {verses[n - 1]}
            </Text>
            <VerseBookmark
              verse={{ book: bookId, chapter, verse: n, text: verses[n - 1] }}
              saved={saved.has(verseKey({ book: bookId, chapter, verse: n }))}
              onChange={setSaved}
            />
          </View>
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

/** Previous is the quiet button; Next, the way forward, is the accent one. */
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
    <PillButton
      label={label}
      variant={isNext ? 'primary' : 'secondary'}
      accessibilityLabel={`${label} chapter, ${chapterTitle(target)}`}
      onPress={onPress}
      style={!stacked && styles.navButtonInRow}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingTop: STACK_SCREEN.contentTop,
    paddingHorizontal: SPACE.screen,
  },
  status: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
  },
  failed: {
    alignItems: 'flex-start',
  },
  retry: {
    marginTop: READER.navGap,
  },
  chapter: {
    gap: READER.verseGap,
  },
  psalmTitle: {
    ...TYPE_ROLES.psalmTitle,
    marginBottom: READER.titleGap - READER.verseGap,
    color: COLORS.muted,
  },
  heading: {
    ...TYPE_ROLES.scriptureHeading,
    marginTop: READER.headingMarginTop,
    marginBottom: READER.headingGap - READER.verseGap,
    color: COLORS.blush,
  },
  // The passage opened from search or Read, on a card. Padding pushed
  // outwards with negative margins, so the text stays in line; the verses
  // inside keep the chapter's spacing between them.
  highlight: {
    gap: READER.verseGap,
    marginHorizontal: -READER.highlightPadX,
    marginVertical: -READER.highlightPadY,
    paddingHorizontal: READER.highlightPadX,
    paddingVertical: READER.highlightPadY,
    borderRadius: RADIUS.image,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  verseRow: {
    flexDirection: 'row',
    gap: READER.bookmarkGap,
  },
  verse: {
    ...TYPE_ROLES.scripture,
    flex: 1,
    color: COLORS.textSoft,
  },
  verseNumber: {
    ...TYPE_ROLES.scriptureNumber,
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
});
