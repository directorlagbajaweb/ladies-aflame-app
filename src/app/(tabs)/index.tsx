import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { Banner } from '@/components/Banner';
import { GlowHero } from '@/components/GlowHero';
import { InfoCard } from '@/components/InfoCard';
import { SearchPill } from '@/components/SearchPill';
import { SectionHeader } from '@/components/SectionHeader';
import { SignupPrompt } from '@/components/SignupPrompt';
import { useTabBarSpace } from '@/components/TabBar';
import { VerseCarousel } from '@/components/VerseCarousel';
import { WeekStrip } from '@/components/WeekStrip';
import { COLORS, HOME, LARGE_TEXT, SPACE, TYPE_ROLES } from '@/constants/theme';
import { chapterTitle, type ChapterRef } from '@/content/bible/navigation';
import { PASSWORD_CHANGED } from '@/content/account/errors';
import { journalCardText } from '@/content/homeCards';
import { greetingFor } from '@/content/profile';
import { useOptionalAuth } from '@/context/AuthContext';
import { useProfileName } from '@/hooks/useProfileName';
import { useScreenReader } from '@/hooks/useScreenReader';
import { lastEntryDate } from '@/services/journalSummary';
import { loadLastChapter } from '@/services/lastChapter';
import { curveDepth } from '@/utils/curve';
import { infoCardsSideBySide } from '@/utils/homeLayout';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { width, fontScale } = useWindowDimensions();
  const screenReader = useScreenReader();
  // Large text or a screen reader: the carousel becomes a vertical stack, so
  // no card's text is cut off at the screen's edge and every card is in reading order.
  const stacked = fontScale >= LARGE_TEXT.stackButtonsAt || screenReader;
  // The cards start cardsTopGap below the top of the glow and cover the rest
  // of it, down past the curved edge.
  const cardsOverlap = HOME.glowBehindCards - HOME.cardsTopGap + curveDepth(width);

  // Signed in: send any streak days that couldn't be sent before (offline).
  const syncStreakNow = useOptionalAuth()?.syncStreakNow;
  useFocusEffect(
    useCallback(() => {
      syncStreakNow?.();
    }, [syncStreakNow])
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: tabBarSpace + HOME.bottomGap }}
      showsVerticalScrollIndicator={false}
    >
      {/* The header and This week sit on the plain dark base, above the
          glow, so their text stays readable at any text size. */}
      <Header paddingTop={insets.top + HOME.headerPaddingTop} stacked={stacked} />
      <PasswordChanged />
      {/* "Maybe later" only: an invitation to make an account. */}
      <SignupPrompt style={styles.banner} />
      <View style={styles.week}>
        <SectionHeader title="This week" />
        <WeekStrip />
      </View>

      {/* Side by side, room above the glow for the Today pill's row, so the
          pill never covers This week. */}
      {!stacked && <View style={{ height: HOME.todayPillRow - HOME.cardsTopGap }} />}
      <GlowHero image="home-hero" minHeight={0}>
        <View style={{ height: HOME.glowBehindCards }} />
      </GlowHero>
      {/* Side by side, the carousel starts with the Today pill's row. */}
      <View style={{ marginTop: -cardsOverlap - (stacked ? 0 : HOME.todayPillRow) }}>
        <VerseCarousel stacked={stacked} />
      </View>

      <View style={styles.sections}>
        <SearchPill label="Search the Bible" onPress={() => router.push('/search')} />
        <InfoCards sideBySide={infoCardsSideBySide(width, fontScale, LARGE_TEXT.stackButtonsAt)} />
      </View>
    </ScrollView>
  );
}

function Header({ paddingTop, stacked }: { paddingTop: number; stacked: boolean }) {
  const name = useProfileName();
  // With large text the greeting goes under the avatar, so it has the full width.
  return (
    <View style={[styles.header, stacked && styles.headerStacked, { paddingTop }]}>
      <Avatar name={name} />
      <Text style={styles.greeting} accessibilityRole="header">
        {greetingFor(name)}
      </Text>
    </View>
  );
}

/** Once, straight after a new password was saved (Forgot password). */
function PasswordChanged() {
  const auth = useOptionalAuth();
  if (!auth?.passwordChanged) return null;
  return (
    <View style={styles.banner}>
      <Banner kind="success" message={PASSWORD_CHANGED} action={{ label: 'OK', onPress: auth.clearPasswordChanged }} />
    </View>
  );
}

function InfoCards({ sideBySide }: { sideBySide: boolean }) {
  const router = useRouter();
  // Undefined until read, so neither card flashes "nothing yet" first.
  const [chapter, setChapter] = useState<ChapterRef | null | undefined>(undefined);
  const [lastEntry, setLastEntry] = useState<number | null | undefined>(undefined);

  // Re-read on every visit: a chapter or an entry may be new since.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadLastChapter().then((ref) => active && setChapter(ref));
      // Only the newest entry's date: nothing is decrypted.
      if (Platform.OS !== 'web') lastEntryDate().then((at) => active && setLastEntry(at));
      return () => {
        active = false;
      };
    }, [])
  );

  const journal = journalCardText(Platform.OS === 'web' ? 'web' : lastEntry);
  const cardStyle = sideBySide ? styles.halfCard : null;

  return (
    <View style={[styles.cards, sideBySide && styles.cardsSideBySide]}>
      {chapter ? (
        <InfoCard
          caption="Bible"
          title={chapterTitle(chapter)}
          line="Pick up where you left off"
          onPress={() =>
            router.push({
              pathname: '/read/[book]/[chapter]',
              params: { book: chapter.book, chapter: String(chapter.chapter) },
            })
          }
          style={cardStyle}
        />
      ) : (
        <InfoCard
          caption="Bible"
          title="Start with Genesis 1"
          line="Open the Bible"
          // Switching tabs this way updates the tab bar's highlight.
          onPress={() => router.navigate('/bible')}
          style={cardStyle}
        />
      )}
      <InfoCard
        caption="Journal"
        title={journal.title}
        line={journal.line}
        onPress={() => router.navigate('/journal')}
        // Web has no journal (journal.web.tsx sends /journal to Home), so
        // there the card only shows its text and can't be pressed.
        disabled={Platform.OS === 'web'}
        style={cardStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACE.screen,
    flexDirection: 'row',
    alignItems: 'center',
    gap: HOME.headerGap,
  },
  headerStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  greeting: {
    ...TYPE_ROLES.h2,
    flexShrink: 1,
    color: COLORS.text,
  },
  banner: {
    marginTop: HOME.sectionGap,
    paddingHorizontal: SPACE.screen,
  },
  week: {
    marginTop: HOME.sectionGap,
    paddingHorizontal: SPACE.screen,
  },
  sections: {
    marginTop: HOME.sectionGap,
    paddingHorizontal: SPACE.screen,
    gap: HOME.sectionGap,
  },
  cards: {
    gap: SPACE.md,
  },
  cardsSideBySide: {
    flexDirection: 'row',
  },
  halfCard: {
    flex: 1,
  },
});
