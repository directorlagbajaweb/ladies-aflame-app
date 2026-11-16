import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import {
  COLORS,
  DISABLED_OPACITY,
  GLASS,
  RADIUS,
  REMINDERS,
  SPACING,
  STACK_SCREEN,
  TYPE,
} from '@/constants/theme';
import {
  DEFAULT_REMINDER,
  formatTime,
  loadReminder,
  saveReminder,
  type ReminderSettings,
} from '@/services/reminder';

// On web, Switch takes the "on" thumb colour from a separate prop that
// React Native's types don't include. Its ref is the hidden checkbox inside;
// the row is the control, so that checkbox is taken out of the tab order.
const WEB_SWITCH: object =
  Platform.OS === 'web'
    ? {
        activeThumbColor: COLORS.onWhite,
        ref: (input: { tabIndex: number } | null) => {
          if (input) input.tabIndex = -1;
        },
      }
    : {};

// Settings only: nothing is scheduled yet.
export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER);
  const [loaded, setLoaded] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let active = true;
    loadReminder().then((stored) => {
      if (!active) return;
      setSettings(stored);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const update = (next: ReminderSettings) => {
    setSettings(next);
    saveReminder(next);
  };

  const time = formatTime(settings.hour, settings.minute);
  const timeEnabled = loaded && settings.enabled;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom + STACK_SCREEN.bottomGap },
      ]}
    >
      <BackButton fallback="/" />
      <Text style={styles.title} accessibilityRole="header">
        Reminders
      </Text>

      <View style={styles.card}>
        {/* The whole row is the switch: one tap target, read as one element
            ("Daily reminder, switch, on/off"). The Switch inside only shows
            the state; touches and screen readers go to the row. */}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Daily reminder"
          accessibilityState={{ checked: settings.enabled, disabled: !loaded }}
          // react-native-web reads the aria-* form; native reads either.
          aria-checked={settings.enabled}
          aria-disabled={!loaded}
          disabled={!loaded}
          style={styles.row}
          onPress={() => update({ ...settings, enabled: !settings.enabled })}
        >
          <Text style={styles.rowText}>Daily reminder</Text>
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            <Switch
              value={settings.enabled}
              disabled={!loaded}
              trackColor={{ false: COLORS.switchTrackOff, true: COLORS.white }}
              ios_backgroundColor={COLORS.switchTrackOff}
              thumbColor={settings.enabled ? COLORS.onWhite : COLORS.text}
              {...WEB_SWITCH}
            />
          </View>
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Reminder time, ${time}`}
          accessibilityState={{ disabled: !timeEnabled }}
          disabled={!timeEnabled}
          style={[styles.row, !timeEnabled && styles.dimmed]}
          onPress={() => setPicking(true)}
        >
          <Text style={styles.rowText}>Reminder time</Text>
          <View style={styles.value}>
            <Text style={styles.valueText}>{time}</Text>
            <Icon name="chevron" size={REMINDERS.chevronSize} color={COLORS.muted} />
          </View>
        </Pressable>
      </View>

      <Text style={[styles.note, styles.firstNote]}>
        A short daily reminder to open your devotional.
      </Text>
      {/* TEMP: remove once reminders are scheduled. */}
      <Text style={styles.note}>Reminders will start working in a later update.</Text>

      <TimePickerSheet
        visible={picking}
        hour={settings.hour}
        minute={settings.minute}
        onCancel={() => setPicking(false)}
        onDone={(hour, minute) => {
          update({ ...settings, hour, minute });
          setPicking(false);
        }}
      />
    </ScrollView>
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
  card: {
    marginTop: REMINDERS.cardMarginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  // With large text the time wraps under the label.
  row: {
    minHeight: REMINDERS.rowMinHeight,
    paddingHorizontal: REMINDERS.rowPaddingX,
    paddingVertical: REMINDERS.rowPaddingY,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: REMINDERS.rowGap,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: REMINDERS.rowPaddingX,
    backgroundColor: GLASS.border,
  },
  dimmed: {
    opacity: DISABLED_OPACITY,
  },
  rowText: {
    ...TYPE.profileRow,
    flexShrink: 1,
    color: COLORS.text,
  },
  value: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: REMINDERS.valueGap,
  },
  valueText: {
    ...TYPE.profileRow,
    color: COLORS.muted,
  },
  note: {
    ...TYPE.subtitle,
    marginTop: REMINDERS.noteGap,
    color: COLORS.muted,
  },
  firstNote: {
    marginTop: REMINDERS.noteMarginTop,
  },
});
