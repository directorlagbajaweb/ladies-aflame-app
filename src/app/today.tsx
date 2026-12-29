import { Fragment, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { GlowHero } from '@/components/GlowHero';
import { Icon } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { ReadMoreText } from '@/components/ReadMoreText';
import { SectionHeader } from '@/components/SectionHeader';
import { VerseActions } from '@/components/VerseActions';
import { WhiteCard } from '@/components/WhiteCard';
import { COLORS, READ, RADIUS, SPACE, STACK_SCREEN, TYPE_ROLES } from '@/constants/theme';
import { getDevotional, type Devotional } from '@/content/devotionals';
import { carouselDays, pastDayNumbers } from '@/content/devotionals/carousel';
import {
  buildReadSections,
  type ReadingRow,
  type ReadSection,
} from '@/content/devotionals/readSections';
import { readDay } from '@/content/devotionals/readDay';
import { useCountToday } from '@/hooks/useCountToday';
import { useSavedDevotionals } from '@/hooks/useSaved';
import { useToday } from '@/hooks/useToday';
import type { SavedDevotional } from '@/services/savedDevotionals';
import type { DateKey } from '@/services/streak';
import { cardVerseStyle } from '@/utils/homeLayout';
import { titleStyle } from '@/utils/titleStyle';

// The day's devotional in full, opened from Home's verse card. The whole
// screen scrolls and no text has a line limit. `?day=N` opens a past day of the cycle (Home's past cards and
// Earlier days) or a saved one (Profile); see readDay for which days are allowed. Opening it counts
// today for the streak (real date only), whichever day it shows.
export default function ReadScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
  const days = carouselDays(today.dateKey);
  const pastDays = pastDayNumbers(days);
  // A saved day opens too, even from an earlier year's cycle. Kept while this
  // screen is open, so removing the save doesn't change what's being read.
  const { items: saves } = useSavedDevotionals();
  const [openedSave, setOpenedSave] = useState<SavedDevotional | null>(null);
  const save = saves?.find((s) => String(s.day) === dayParam) ?? null;
  if (save && openedSave?.day !== save.day) setOpenedSave(save);
  const day = readDay(dayParam, today.day, openedSave ? [...pastDays, openedSave.day] : pastDays);
  const date =
    day === today.day
      ? today.dateKey
      : (days.past.find((d) => d.day === day)?.dateKey ?? openedSave?.date ?? today.dateKey);
  const devotional = getDevotional(day) ?? today.devotional;
  useCountToday();
  const { fontScale } = useWindowDimensions();
  // Steps down and stops growing at large text, so no word breaks mid-word.
  const heading = titleStyle(fontScale);

  const [title, ...sections] = buildReadSections(devotional);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      {/* A small glow band with no warm spot, so the title is readable on all of it. */}
      <GlowHero warm={false} minHeight={0}>
        <View style={[styles.band, { paddingTop: insets.top }]}>
          <BackButton fallback="/" />
          {title.kind === 'title' && (
            <Text
              style={[heading.style, styles.title]}
              accessibilityRole="header"
              maxFontSizeMultiplier={heading.maxFontSizeMultiplier}
            >
              {title.text}
            </Text>
          )}
        </View>
      </GlowHero>
      <View style={styles.body}>
        {sections.map((section) => (
          <Section key={section.kind} section={section} devotional={devotional} date={date} />
        ))}
      </View>
    </ScrollView>
  );
}

function Section({
  section,
  devotional,
  date,
}: {
  section: ReadSection;
  devotional: Devotional;
  date: DateKey;
}) {
  const router = useRouter();

  switch (section.kind) {
    case 'title':
      return null;
    case 'verseLabel':
      return <Text style={styles.verseLabel}>{section.text}</Text>;
    case 'verse':
      return (
        // The white card, as today's verse card on Home.
        <WhiteCard style={styles.verseCard}>
          <Icon name="quote" size={READ.quoteSize} color={COLORS.accentOnLight} />
          <Text selectable style={[styles.verse, cardVerseStyle(section.text)]}>
            {section.text}
          </Text>
          <Text style={styles.reference}>{section.reference}</Text>
          <VerseActions key={devotional.day} devotional={devotional} date={date} />
        </WhiteCard>
      );
    case 'weeklyTheme':
      return (
        <View style={styles.theme}>
          <Text style={styles.themeLabel}>{section.label}</Text>
          <Text style={styles.themeText}>{section.text}</Text>
        </View>
      );
    case 'reading':
      return (
        <Block heading={section.heading}>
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
        </Block>
      );
    case 'reflection':
    case 'prayer':
      // In the white card; long text collapses with Read more.
      return (
        <Block heading={section.heading}>
          <ReadMoreText paragraphs={section.paragraphs} paragraphGap={READ.paragraphGap} />
        </Block>
      );
    case 'selfReflection':
      return (
        <Block heading={section.heading}>
          <Paragraphs items={section.questions} />
        </Block>
      );
    case 'journal':
      // Web has no journal (journal-entry.web.tsx sends /journal-entry to
      // Home), so the button isn't shown there.
      if (Platform.OS === 'web') return null;
      return (
        <PillButton
          label={section.label}
          // Pushed over Read, so Save or Back returns here.
          onPress={() => router.push('/journal-entry')}
          style={styles.journalButton}
        />
      );
  }
}

/** A section: its heading (a header for screen readers), then its content. */
function Block({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <SectionHeader title={heading} />
      <View style={styles.sectionBody}>{children}</View>
    </View>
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
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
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
  band: {
    paddingHorizontal: SPACE.screen,
    paddingBottom: READ.bandPaddingBottom,
  },
  title: {
    marginTop: STACK_SCREEN.titleGap,
    color: COLORS.text,
  },
  body: {
    paddingTop: SPACE.sm,
    paddingHorizontal: SPACE.screen,
  },
  verseLabel: {
    ...TYPE_ROLES.overline,
    marginBottom: READ.labelGap,
    color: COLORS.blush,
  },
  verseCard: {
    padding: READ.verseCardPadding,
    gap: READ.verseGap,
  },
  verse: {
    ...TYPE_ROLES.verse,
    color: COLORS.ink,
  },
  reference: {
    ...TYPE_ROLES.label,
    color: COLORS.inkMuted,
  },
  theme: {
    marginTop: READ.headingGap,
  },
  themeLabel: {
    ...TYPE_ROLES.overline,
    color: COLORS.blush,
  },
  themeText: {
    ...TYPE_ROLES.body,
    color: COLORS.text,
  },
  section: {
    marginTop: READ.sectionGap,
  },
  sectionBody: {
    marginTop: READ.headingGap,
  },
  rows: {
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  row: {
    minHeight: READ.rowHeight,
    paddingHorizontal: READ.rowPaddingX,
    paddingVertical: READ.rowPaddingY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: READ.rowGap,
  },
  rowPressed: {
    backgroundColor: COLORS.raised,
  },
  rowText: {
    ...TYPE_ROLES.label,
    flex: 1,
    color: COLORS.text,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: READ.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  paragraphs: {
    gap: READ.paragraphGap,
  },
  paragraph: {
    ...TYPE_ROLES.body,
    color: COLORS.textSoft,
  },
  journalButton: {
    marginTop: READ.journalMarginTop,
  },
});
