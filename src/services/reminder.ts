import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * Daily reminder settings: on or off, and a time of day.
 *
 * This only stores the choice; reminderControl.ts keeps the scheduled
 * notifications in step with it. The settings are not sensitive, so they are stored unencrypted in
 * AsyncStorage. Nothing here is logged or sent anywhere.
 */

export const REMINDER_KEY = 'ladiesaflame.reminder';

export type ReminderSettings = {
  enabled: boolean;
  /** 0 to 23. */
  hour: number;
  /** 0 to 59. */
  minute: number;
};

export type Period = 'AM' | 'PM';

export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, hour: 6, minute: 0 };

/** Picker options: hours 1 to 12, minutes in 5-minute steps. */
export const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
export const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
export const PERIODS: Period[] = ['AM', 'PM'];

/** 24-hour to 12-hour: 0 is 12 AM, 12 is 12 PM. */
export function to12Hour(hour: number): { hour12: number; period: Period } {
  return { hour12: hour % 12 === 0 ? 12 : hour % 12, period: hour < 12 ? 'AM' : 'PM' };
}

/** 12-hour to 24-hour: 12 AM is 0, 12 PM is 12. */
export function to24Hour(hour12: number, period: Period): number {
  return (hour12 % 12) + (period === 'PM' ? 12 : 0);
}

export const padMinute = (minute: number) => String(minute).padStart(2, '0');

/** "6:00 AM", "12:05 PM". */
export function formatTime(hour: number, minute: number): string {
  const { hour12, period } = to12Hour(hour);
  return `${hour12}:${padMinute(minute)} ${period}`;
}

const isWhole = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

/** Stored settings if they are valid, otherwise the defaults. */
export function parseReminder(value: unknown): ReminderSettings {
  if (typeof value !== 'object' || value === null) return DEFAULT_REMINDER;
  const { enabled, hour, minute } = value as Record<string, unknown>;
  if (typeof enabled !== 'boolean' || !isWhole(hour, 23) || !isWhole(minute, 59)) {
    return DEFAULT_REMINDER;
  }
  return { enabled, hour, minute };
}

// Storage. Any failure means the defaults are used and the app carries on.

export async function loadReminder(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_KEY);
    return raw ? parseReminder(JSON.parse(raw)) : DEFAULT_REMINDER;
  } catch {
    return DEFAULT_REMINDER;
  }
}

// Writes run one after another, so a quick toggle can't be overwritten by an
// older write that finishes late.
let writes: Promise<void> = Promise.resolve();

export function saveReminder(settings: ReminderSettings): Promise<void> {
  const value = JSON.stringify(parseReminder(settings));
  writes = writes
    .then(() => AsyncStorage.setItem(REMINDER_KEY, value))
    .catch(() => {
      // Storage failed: the setting just isn't kept.
    });
  return writes;
}
