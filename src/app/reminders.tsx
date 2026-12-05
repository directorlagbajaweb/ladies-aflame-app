import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { Icon } from '@/components/Icon';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import {
  BUTTON,
  COLORS,
  DISABLED_OPACITY,
  GLASS,
  RADIUS,
  REMINDERS,
  SPACING,
  STACK_SCREEN,
  TYPE,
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
          accessibilityState={{ checked: settings.enabled, disabled: !switchEnabled, busy }}
          // react-native-web reads the aria-* form; native reads either.
          aria-checked={settings.enabled}
          aria-disabled={!switchEnabled}
          disabled={!switchEnabled}
          style={[styles.row, !supported && styles.dimmed]}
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
      {!supported && <Text style={styles.note}>Reminders work on iPhone and Android only.</Text>}
      {failed && <Text style={styles.notice}>Couldn&apos;t set the reminder. Please try again.</Text>}

      {showSettingsHelp && (
        <View style={styles.help}>
          <Text style={styles.helpText}>
            Notifications are turned off for Ladies Aflame. To get a daily reminder, allow
            notifications in Settings.
          </Text>
          <Pressable accessibilityRole="button" onPress={openSettings} style={styles.settingsButton}>
            <Text style={styles.settingsButtonText}>Open Settings</Text>
          </Pressable>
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
  notice: {
    ...TYPE.subtitle,
    marginTop: REMINDERS.noteGap,
    color: COLORS.blush,
  },
  help: {
    marginTop: REMINDERS.helpMarginTop,
  },
  helpText: {
    ...TYPE.subtitle,
    color: COLORS.text,
  },
  settingsButton: {
    minHeight: BUTTON.height,
    paddingVertical: BUTTON.paddingY,
    paddingHorizontal: SPACING.screenX,
    marginTop: REMINDERS.settingsButtonMarginTop,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  settingsButtonText: {
    ...TYPE.button,
    color: COLORS.onAccent,
  },
});
