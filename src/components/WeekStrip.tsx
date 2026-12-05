import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { COLORS, HOME, TYPE_ROLES } from '@/constants/theme';
import { useStreak } from '@/hooks/useStreak';

/**
 * The real week, Monday to Sunday. A day is done when Prayer or Read was
 * opened that day: an accent circle with a check. Today, not done yet, has a
 * white ring. Screen readers hear one summary of the week.
 */
export function WeekStrip() {
  const { week } = useStreak();
  const done = week.filter((d) => d.done).map((d) => d.name);
  const summary = done.length
    ? `This week, done on ${done.join(', ')}`
    : 'This week, no day done yet';

  return (
    <View style={styles.row} accessible accessibilityLabel={summary}>
      {week.map((day) => (
        <View key={day.key} style={styles.day}>
          <View
            style={[
              styles.circle,
              day.isToday && !day.done && styles.today,
              day.done && styles.done,
            ]}
          >
            {day.done && <Icon name="check" size={HOME.checkSize} color={COLORS.onAccent} />}
          </View>
          <Text style={[styles.letter, day.isToday && styles.letterToday]}>{day.letter}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: HOME.weekRowMarginTop,
    flexDirection: 'row',
    gap: HOME.dayGap,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: HOME.dayLabelGap,
  },
  circle: {
    width: HOME.daySize,
    height: HOME.daySize,
    borderRadius: HOME.daySize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: HOME.dayRing,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  today: {
    borderWidth: HOME.todayRing,
    borderColor: COLORS.text,
  },
  done: {
    borderWidth: 0,
    backgroundColor: COLORS.accent,
  },
  letter: {
    ...TYPE_ROLES.tab,
    color: COLORS.muted,
  },
  letterToday: {
    color: COLORS.text,
  },
});
