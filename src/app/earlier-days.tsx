import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  COLORS,
  EARLIER_DAYS,
  RADIUS,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { getDevotional } from '@/content/devotionals';
import { carouselDays, earlierDayLabel, earlierDays, type PastDay } from '@/content/devotionals/carousel';
import { fromDateKey } from '@/content/devotionals/today';
import { useToday } from '@/hooks/useToday';
import { formatLongDate } from '@/utils/date';

// Every past day of the cycle, newest first; each row opens that day's Read.
// Reached from Home's "Earlier days" button, shown with large text or a
// screen reader in place of swiping back. The list is virtualised.
export default function EarlierDaysScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { dateKey, previewDay } = useToday();
  const days = useMemo(() => earlierDays(carouselDays(dateKey, previewDay)), [dateKey, previewDay]);

  return (
    <FlatList
      style={styles.screen}
      data={days}
      keyExtractor={(d) => String(d.day)}
      ListHeaderComponent={
        <View style={styles.header}>
          <ScreenHeader title="Earlier days" fallback="/" />
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No earlier days yet.</Text>}
      ItemSeparatorComponent={Gap}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
      renderItem={({ item }) => (
        <DayRow
          day={item}
          onPress={() => router.push({ pathname: '/today', params: { day: String(item.day) } })}
        />
      )}
    />
  );
}

function DayRow({ day, onPress }: { day: PastDay; onPress: () => void }) {
  const devotional = getDevotional(day.day);
  if (!devotional) return null;
  const date = formatLongDate(fromDateKey(day.dateKey).getTime());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={earlierDayLabel(devotional, date)}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowText}>
        <Text style={styles.meta}>
          Day {devotional.day} · {date}
        </Text>
        <Text style={styles.title}>{devotional.title}</Text>
      </View>
      <Icon name="chevron" size={EARLIER_DAYS.chevronSize} color={COLORS.muted} />
    </Pressable>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    marginBottom: STACK_SCREEN.contentTop,
  },
  empty: {
    ...TYPE_ROLES.body,
    marginHorizontal: SPACE.screen,
    color: COLORS.muted,
  },
  row: {
    marginHorizontal: SPACE.screen,
    padding: EARLIER_DAYS.rowPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  rowPressed: {
    backgroundColor: COLORS.raised,
  },
  rowText: {
    flex: 1,
    gap: EARLIER_DAYS.rowTextGap,
  },
  meta: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.blush,
  },
  title: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
  },
  gap: {
    height: EARLIER_DAYS.rowGap,
  },
});
