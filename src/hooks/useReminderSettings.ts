import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { notificationsBlocked, remindersSupported } from '@/services/notifications';
import { DEFAULT_REMINDER, loadReminder, type ReminderSettings } from '@/services/reminder';
import { setReminderTime, setRemindersEnabled } from '@/services/reminderControl';

/**
 * Everything the Reminders screen shows and does, so the screen only lays it
 * out. `blocked` is true while the switch is off and notifications are off for
 * this app in Settings (rechecked when the app comes back from Settings).
 */
export function useReminderSettings() {
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const check = () => notificationsBlocked().then((b) => active && setBlocked(b));
    loadReminder().then((stored) => {
      if (!active) return;
      setSettings(stored);
      setLoaded(true);
    });
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      check();
      // A return from Settings may have turned reminders off (permission removed).
      loadReminder().then((stored) => active && setSettings(stored));
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const toggle = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const { settings: next, result } = await setRemindersEnabled(settings, !settings.enabled);
    setSettings(next);
    setBlocked(result === 'denied');
    setFailed(result === 'failed');
    setBusy(false);
  }, [busy, settings]);

  const setTime = useCallback(
    async (hour: number, minute: number) => {
      setSettings({ ...settings, hour, minute });
      setSettings(await setReminderTime(settings, hour, minute));
    },
    [settings]
  );

  return {
    settings,
    loaded,
    busy,
    supported: remindersSupported(),
    /** Switch off and notifications off in Settings: show how to allow them. */
    showSettingsHelp: !settings.enabled && blocked,
    failed,
    toggle,
    setTime,
    openSettings: () => Linking.openSettings().catch(() => {}),
  };
}
