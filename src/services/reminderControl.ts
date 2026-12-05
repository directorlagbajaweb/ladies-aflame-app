import { loadReminder, saveReminder, type ReminderSettings } from './reminder';
import { syncReminders, turnRemindersOff, turnRemindersOn, type TurnOnResult } from './notifications';

/*
 * What the Reminders screen and the app start-up call: keeps the saved
 * settings and the scheduled notifications in step. The screen holds no
 * logic of its own.
 */

/**
 * Switch on: saved as on only when reminders were really scheduled.
 * Switch off: saved as off and our reminders cancelled.
 * Returns the settings to show and, when switching on, what happened.
 */
export async function setRemindersEnabled(
  settings: ReminderSettings,
  enabled: boolean
): Promise<{ settings: ReminderSettings; result: TurnOnResult | 'off' }> {
  if (!enabled) {
    const next = { ...settings, enabled: false };
    await saveReminder(next);
    await turnRemindersOff();
    return { settings: next, result: 'off' };
  }
  const result = await turnRemindersOn(settings);
  const next = { ...settings, enabled: result === 'on' };
  await saveReminder(next);
  return { settings: next, result };
}

/** A new time: saved, and the window re-planned if reminders are on. */
export async function setReminderTime(
  settings: ReminderSettings,
  hour: number,
  minute: number
): Promise<ReminderSettings> {
  const next = { ...settings, hour, minute };
  await saveReminder(next);
  if (next.enabled) {
    if ((await syncReminders(next)) === 'permissionLost') return turnOffAfterPermissionLost(next);
  }
  return next;
}

/**
 * On launch and on return to the foreground: re-plans from the saved
 * settings. If notifications were turned off in Settings, the switch is
 * saved as off. Returns the settings now in effect.
 */
export async function syncSavedReminders(): Promise<ReminderSettings> {
  const settings = await loadReminder();
  const result = await syncReminders(settings);
  return result === 'permissionLost' ? turnOffAfterPermissionLost(settings) : settings;
}

async function turnOffAfterPermissionLost(settings: ReminderSettings): Promise<ReminderSettings> {
  const next = { ...settings, enabled: false };
  await saveReminder(next);
  return next;
}
