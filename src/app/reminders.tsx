import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { PillButton } from '@/components/PillButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import {
  COLORS,
  DISABLED_OPACITY,
  RADIUS,
  REMINDERS,
  SPACE,
  STACK_SCREEN,
  TYPE_ROLES,
} from '@/constants/theme';
import { useReminderSettings } from '@/hooks/useReminderSettings';
import { formatTime } from '@/services/reminder';

// On web, Switch takes the "on" thumb colour from a separate prop that
// React Native's types don't include. Its ref is the hidden checkbox inside;
// the row is the control, so that checkbox is taken out of the tab order.
const WEB_SWITCH: object =
  Platform.OS === 'web'
    ? {
        activeThumbColor: COLORS.onAccent,
        ref: (input: { tabIndex: number } | null) => {
          if (input) input.tabIndex = -1;
        },
      }
    : {};

// The daily reminder: on or off, and its time. All the logic (permission,
// scheduling, saving) lives in useReminderSettings and the services.
export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  const {
    settings,
    loaded,
    busy,
    supported,
    showSettingsHelp,
    failed,
    toggle,
    setTime,
    openSettings,
  } = useReminderSettings();

  const time = formatTime(settings.hour, settings.minute);
  const switchEnabled = loaded && supported && !busy;
  const timeEnabled = loaded && settings.enabled && !busy;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + STACK_SCREEN.bottomGap }}
    >
      <ScreenHeader title="Reminders" fallback="/" />
      <View style={styles.content}>

      <View style={styles.card}>
        {/* The whole row is the switch: one tap target, read as one element
            ("Daily reminder, switch, on/off"). The Switch inside only shows
            the state; touches and screen readers go to the row. */}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Daily reminder"
          accessibilityState={{ checked: settings.enabled, disabled: !switchEnabled, busy }}
          // react-native-web reads the aria-* form; native reads either.
          aria-checked={settings.enabled}
          aria-disabled={!switchEnabled}
          disabled={!switchEnabled}
          style={({ pressed }) => [
            styles.row,
            pressed && styles.rowPressed,
            !supported && styles.dimmed,
          ]}
          onPress={toggle}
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
              disabled={!switchEnabled}
              trackColor={{ false: COLORS.switchTrackOff, true: COLORS.accent }}
              ios_backgroundColor={COLORS.switchTrackOff}
              thumbColor={settings.enabled ? COLORS.onAccent : COLORS.text}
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
          style={({ pressed }) => [
            styles.row,
            pressed && styles.rowPressed,
            !timeEnabled && styles.dimmed,
          ]}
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
      {!supported && <Text style={styles.note}>Reminders work on iPhone and Android only.</Text>}
      {failed && <Text style={styles.notice}>Couldn&apos;t set the reminder. Please try again.</Text>}

      {showSettingsHelp && (
        <View style={styles.help}>
          <Text style={styles.helpText}>
            Notifications are turned off for Ladies Aflame. To get a daily reminder, allow
            notifications in Settings.
          </Text>
          <PillButton label="Open Settings" onPress={openSettings} style={styles.settingsButton} />
        </View>
      )}

      <TimePickerSheet
        visible={picking}
        hour={settings.hour}
        minute={settings.minute}
        onCancel={() => setPicking(false)}
        onDone={(hour, minute) => {
          setTime(hour, minute);
          setPicking(false);
        }}
      />
      </View>
    </ScrollView>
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
  card: {
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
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
  rowPressed: {
    backgroundColor: COLORS.raised,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: REMINDERS.rowPaddingX,
    backgroundColor: COLORS.border,
  },
  dimmed: {
    opacity: DISABLED_OPACITY,
  },
  rowText: {
    ...TYPE_ROLES.label,
    flexShrink: 1,
    color: COLORS.text,
  },
  value: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: REMINDERS.valueGap,
  },
  valueText: {
    ...TYPE_ROLES.label,
    color: COLORS.muted,
  },
  note: {
    ...TYPE_ROLES.bodySmall,
    marginTop: REMINDERS.noteGap,
    color: COLORS.muted,
  },
  firstNote: {
    marginTop: REMINDERS.noteMarginTop,
  },
  notice: {
    ...TYPE_ROLES.bodySmall,
    marginTop: REMINDERS.noteGap,
    color: COLORS.blush,
  },
  help: {
    marginTop: REMINDERS.helpMarginTop,
    padding: REMINDERS.rowPaddingX,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  helpText: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.text,
  },
  settingsButton: {
    marginTop: REMINDERS.settingsButtonMarginTop,
  },
});
