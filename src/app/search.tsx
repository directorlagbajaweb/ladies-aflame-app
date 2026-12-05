import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import {
  CHIP_GLASS,
  COLORS,
  GLASS,
  RADIUS,
  SEARCH,
  SPACING,
  STACK_SCREEN,
  TYPE,
} from '@/constants/theme';
import { formatReference, parseReference, type VerseRef } from '@/content/bible/reference';
import {
  highlight,
  loadSearchIndex,
  queryWords,
  searchVerses,
  verseCount,
  type SearchResult,
  type SearchVerse,
} from '@/content/bible/search';

const EXAMPLES = ['John 3:16', 'Psalm 23', 'hope'];

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'done'; query: string; result: SearchResult };

// PRIVACY: the search text stays in this screen's state. It is never logged,
// stored, sent anywhere or put in a route; results open by book, chapter and
// verse only.
export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const input = useRef<TextInputInstance>(null);

  const [text, setText] = useState('');
  // The text a word search runs on: follows `text` once typing pauses.
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ status: 'idle' });

  const reference = parseReference(text);
  const searchable = !reference && queryWords(text) !== null;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text), SEARCH.debounceMs);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    if (parseReference(query) || !queryWords(query)) {
      setState({ status: 'idle' });
      return;
    }
    let active = true;
    // The first search waits while the books load; after that the index is in
    // memory and earlier results stay up until the new ones replace them.
    setState((s) => (s.status === 'done' ? s : { status: 'loading' }));
    loadSearchIndex().then(
      (index) => {
        const result = searchVerses(index, query);
        if (active && result) setState({ status: 'done', query, result });
      },
      () => active && setState({ status: 'failed' })
    );
    return () => {
      active = false;
    };
  }, [query, attempt]);

  const open = (ref: VerseRef) =>
    router.push({
      pathname: '/read/[book]/[chapter]',
      params: {
        book: ref.book,
        chapter: String(ref.chapter),
        ...(ref.verse !== undefined && { verse: String(ref.verse) }),
      },
    });

  const fill = (value: string) => {
    setText(value);
    setQuery(value);
  };

  const submit = () => {
    if (reference) {
      open(reference);
      return;
    }
    setQuery(text);
    setAttempt((n) => n + 1);
  };

  // Results only for the text currently in the field.
  const shown = searchable && state.status === 'done' && state.query === query ? state : null;
  const results = shown ? shown.result.results : [];
  // From the second character, say "Searching..." while typing pauses and
  // while the search runs, instead of leaving the list blank.
  const settled = query === text;
  const searching =
    searchable && !shown && (!settled || state.status === 'loading' || state.status === 'idle');

  const header = (
    <View style={styles.listHeader}>
      {reference && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Go to ${formatReference(reference)}`}
          style={styles.goRow}
          onPress={() => open(reference)}
        >
          <Text style={styles.goText}>
            Go to <Text style={styles.goReference}>{formatReference(reference)}</Text>
          </Text>
          <Icon name="chevron" size={SEARCH.clearIconSize} color={COLORS.muted} />
        </Pressable>
      )}

      {!reference && !searchable && (
        <View>
          <Text style={styles.muted}>Type a word, or a verse like John 3:16.</Text>
          <View style={styles.chips}>
            {EXAMPLES.map((example) => (
              <Pressable
                key={example}
                accessibilityRole="button"
                accessibilityLabel={`Search for ${example}`}
                hitSlop={(44 - SEARCH.chipHeight) / 2}
                style={styles.chip}
                onPress={() => fill(example)}
              >
                <Text style={styles.chipText}>{example}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {searching && <Text style={styles.muted}>Searching...</Text>}
      {searchable && settled && state.status === 'failed' && (
        <Text style={styles.muted}>Couldn&apos;t search right now. Press Search to try again.</Text>
      )}
      {shown && shown.result.total === 0 && (
        <Text style={styles.muted}>No verses found for “{shown.query.trim()}”.</Text>
      )}
      {shown && shown.result.total > 0 && (
        <Text style={[styles.muted, styles.count]} accessibilityRole="header">
          {verseCount(shown.result.total)}
        </Text>
      )}
    </View>
  );

  const footer =
    shown && shown.result.total > shown.result.results.length ? (
      <Text style={[styles.muted, styles.limit]}>
        Showing the first {shown.result.results.length}. Try a more specific search.
      </Text>
    ) : undefined;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <BackButton fallback="/bible" />
        <View style={styles.field}>
          <Icon name="search" size={SEARCH.fieldIconSize} color={COLORS.muted} />
          <TextInput
            ref={input}
            style={styles.input}
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            autoFocus
            returnKeyType="search"
            enterKeyHint="search"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Search the Bible"
            placeholderTextColor={COLORS.muted}
            accessibilityLabel="Search the Bible"
          />
          {text.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clear}
              onPress={() => {
                fill('');
                input.current?.focus();
              }}
            >
              <Icon name="close" size={SEARCH.clearIconSize} color={COLORS.muted} />
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(v) => `${v.ref.book}.${v.ref.chapter}.${v.ref.verse}`}
        renderItem={({ item }) => (
          <ResultRow verse={item} query={shown?.query ?? ''} onPress={() => open(item.ref)} />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ItemSeparatorComponent={Divider}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
        ]}
      />
    </View>
  );
}

function ResultRow({ verse, query, onPress }: { verse: SearchVerse; query: string; onPress: () => void }) {
  const reference = formatReference(verse.ref);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${reference}, ${verse.text}`}
      style={styles.row}
      onPress={onPress}
    >
      <Text style={styles.rowReference}>{reference}</Text>
      {/* No line limit: a verse is never cut off. */}
      <Text style={styles.rowVerse}>
        {highlight(verse.text, query).map((part, i) =>
          part.match ? (
            <Text key={i} style={styles.match}>
              {part.text}
            </Text>
          ) : (
            part.text
          )
        )}
      </Text>
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.screenX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SEARCH.headerGap,
  },
  field: {
    flex: 1,
    minHeight: SEARCH.fieldHeight,
    paddingVertical: SEARCH.fieldPaddingY,
    paddingLeft: SEARCH.fieldPaddingLeft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SEARCH.fieldIconGap,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  input: {
    ...TYPE.searchInput,
    flex: 1,
    alignSelf: 'stretch',
    color: COLORS.text,
  },
  clear: {
    width: SEARCH.clearSize,
    height: SEARCH.clearSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: SPACING.screenX,
    paddingTop: SEARCH.contentMarginTop,
  },
  listHeader: {
    gap: SEARCH.hintGap,
  },
  muted: {
    ...TYPE.subtitle,
    color: COLORS.muted,
  },
  chips: {
    marginTop: SEARCH.hintGap,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SEARCH.chipGap,
  },
  chip: {
    minHeight: SEARCH.chipHeight,
    maxWidth: '100%',
    paddingHorizontal: SEARCH.chipPaddingX,
    paddingVertical: SEARCH.chipPaddingY,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: CHIP_GLASS.border,
    backgroundColor: CHIP_GLASS.fill,
  },
  chipText: {
    ...TYPE.chip,
    color: COLORS.text,
  },
  goRow: {
    minHeight: SEARCH.rowMinHeight,
    marginBottom: SEARCH.goMarginBottom - SEARCH.hintGap,
    paddingHorizontal: SEARCH.fieldPaddingLeft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SEARCH.goGap,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  goText: {
    ...TYPE.profileRow,
    flexShrink: 1,
    color: COLORS.white,
  },
  goReference: {
    color: COLORS.blush,
  },
  count: {
    marginBottom: SEARCH.countMarginBottom,
  },
  row: {
    minHeight: SEARCH.rowMinHeight,
    paddingVertical: SEARCH.rowPaddingY,
    justifyContent: 'center',
    gap: SEARCH.rowGap,
  },
  rowReference: {
    ...TYPE.resultReference,
    color: COLORS.blush,
  },
  rowVerse: {
    ...TYPE.resultVerse,
    color: COLORS.white,
  },
  match: {
    color: COLORS.blush,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: GLASS.border,
  },
  limit: {
    marginTop: SEARCH.limitMarginTop,
  },
});
