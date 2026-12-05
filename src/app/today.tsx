import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import {
  BUTTON,
  COLORS,
  RADIUS,
  READ,
  SPACING,
  STACK_SCREEN,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import {
  buildReadSections,
  type ReadingRow,
  type ReadSection,
} from '@/content/devotionals/readSections';
import { getDevotional } from '@/content/devotionals';
import { carouselDays } from '@/content/devotionals/carousel';
import { readDay } from '@/content/devotionals/readDay';
import { useCountToday } from '@/hooks/useCountToday';
import { useToday } from '@/hooks/useToday';
import { homeVerseStyle } from '@/utils/homeLayout';

// The day's devotional in full, opened from Home's verse card. The whole
// screen scrolls and no text has a line limit. Follows the development preview
// day (useToday). `?day=N` opens an earlier day (Home's yesterday card); see
// readDay for which days are allowed. Opening it counts today for the streak
// (real date only), whichever day it shows.
export default function ReadScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
  const yesterday = carouselDays(today.dateKey, today.previewDay).yesterday;
  const day = readDay(dayParam, today.day, yesterday?.day ?? null);
  const devotional = getDevotional(day) ?? today.devotional;
  useCountToday();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
      ]}
    >
      <BackButton fallback="/" />
      {buildReadSections(devotional).map((section) => (
        <Section key={section.kind} section={section} />
      ))}
    </ScrollView>
  );
}

function Section({ section }: { section: ReadSection }) {
  const router = useRouter();

  switch (section.kind) {
    case 'title':
      return (
        <Text style={styles.title} accessibilityRole="header">
          {section.text}
        </Text>
      );
    case 'verseLabel':
      return <Text style={styles.verseLabel}>{section.text}</Text>;
    case 'verse':
      return (
        <View style={styles.verseCard}>
          <Text selectable style={[styles.verse, homeVerseStyle(section.text)]}>
            {section.text}
          </Text>
          <View style={styles.reference}>
            <Icon name="book" size={READ.referenceIconSize} color={COLORS.muted} />
            <Text style={styles.referenceText}>{section.reference}</Text>
          </View>
        </View>
      );
    case 'weeklyTheme':
      return (
        <Text style={styles.theme}>
          <Text style={styles.themeLabel}>{section.label}: </Text>
          {section.text}
        </Text>
      );
    case 'reading':
      return (
        <View style={styles.section}>
          <Heading text={section.heading} />
          <View style={styles.rows}>
            {section.rows.map((row, i) => (
              <Fragment key={`${row.label}-${i}`}>
                {i > 0 && <View style={styles.divider} />}
                <PassageRow
                  row={row}
                  onPress={() =>
                    router.push({ pathname: '/read/[book]/[chapter]', params: row.params })
                  }
                />
              </Fragment>
            ))}
          </View>
        </View>
      );
    case 'reflection':
      return (
        <View style={styles.section}>
          <Heading text={section.heading} />
          <Paragraphs items={section.paragraphs} />
        </View>
      );
    case 'selfReflection':
      return (
        <View style={styles.section}>
          <Heading text={section.heading} />
          <Paragraphs items={section.questions} />
        </View>
      );
    case 'journal':
      return (
        <Pressable
          accessibilityRole="button"
          // Pushed over Read, so Save or Back returns here.
          onPress={() => router.push('/journal-entry')}
          style={styles.journalButton}
        >
          <Text style={styles.journalText}>{section.label}</Text>
        </Pressable>
      );
  }
}

function Heading({ text }: { text: string }) {
  return (
    <Text style={styles.heading} accessibilityRole="header">
      {text}
    </Text>
  );
}

// Spacing between paragraphs comes from the gap, never from blank lines.
function Paragraphs({ items }: { items: string[] }) {
  return (
    <View style={styles.paragraphs}>
      {items.map((text, i) => (
        <Text key={i} selectable style={styles.paragraph}>
          {text}
        </Text>
      ))}
    </View>
  );
}

function PassageRow({ row, onPress }: { row: ReadingRow; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.accessibilityLabel}
      onPress={onPress}
      style={styles.row}
    >
      <Icon name="book" size={READ.rowIconSize} color={COLORS.blush} />
      <Text style={styles.rowText}>{row.label}</Text>
      <Icon name="chevron" size={READ.chevronSize} color={COLORS.muted} />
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
  verseLabel: {
    ...TYPE.caption,
    marginTop: READ.cardMarginTop,
    marginBottom: READ.labelGap - READ.cardMarginTop,
    color: COLORS.blush,
  },
  // The Home card's surface.
  verseCard: {
    marginTop: READ.cardMarginTop,
    padding: READ.cardPadding,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.cardBorder,
    backgroundColor: COLORS.surface,
  },
  verse: {
    ...TYPE.verse,
    color: COLORS.text,
  },
  reference: {
    marginTop: READ.referenceGap,
    flexDirection: 'row',
    alignItems: 'center',
    gap: READ.referenceIconGap,
  },
  referenceText: {
    ...TYPE.reference,
    flexShrink: 1,
    color: COLORS.muted,
  },
  theme: {
    ...TYPE.subtitle,
    marginTop: READ.themeMarginTop,
    color: COLORS.text,
  },
  themeLabel: {
    color: COLORS.blush,
  },
  section: {
    marginTop: READ.sectionMarginTop,
  },
  heading: {
    ...TYPE.sectionHeading,
    marginBottom: READ.headingGap,
    color: COLORS.text,
  },
  rows: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.cardBorder,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  row: {
    minHeight: READ.rowHeight,
    paddingHorizontal: READ.rowPaddingX,
    paddingVertical: READ.rowPaddingY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: READ.rowGap,
  },
  rowText: {
    ...TYPE.bookName,
    flex: 1,
    color: COLORS.text,
  },
  divider: {
    height: READ.divider,
    marginLeft: READ.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  paragraphs: {
    gap: READ.paragraphGap,
  },
  paragraph: {
    ...TYPE.readBody,
    color: COLORS.textSoft,
  },
  journalButton: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: SPACING.screenX,
    marginTop: READ.journalMarginTop,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  journalText: {
    ...TYPE.button,
    color: COLORS.onAccent,
  },
});
