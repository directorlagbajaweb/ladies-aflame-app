import { getDevotional } from '@/content/devotionals';
import { dayNumberFor } from '@/content/devotionals/today';
import { addDays, toDateKey, type DateKey } from '@/services/streak';

import type { ReminderSettings } from './reminder';

/*
 * Daily reminder planning. Pure: no Expo imports, and "now" is always passed
 * in. src/services/notifications.ts turns the plan into real notifications.
 *
 * Every notification we schedule carries data.source = REMINDER_SOURCE, so we
 * only ever cancel our own. The plan covers the next REMINDER_WINDOW reminder
 * times, each with that date's devotional (dayNumberFor the real date, never
 * the development preview day). Re-planning happens on launch, on return to
 * the foreground, and whenever the switch or the time changes, so the window
 * keeps rolling forward. iOS keeps only the 64 soonest pending local
 * notifications per app; we never hold more than REMINDER_WINDOW (30).
 */

export const REMINDER_SOURCE = 'ladiesaflame.dailyReminder';
export const REMINDER_WINDOW = 30;
export const REMINDER_TITLE = "Today's devotional";
/** Where a tap on the notification goes. */
export const REMINDER_URL = '/today';
export const REMINDER_CHANNEL = { id: 'daily-devotional', name: 'Daily devotional' } as const;

export type PlannedReminder = {
  /** Our notification identifier, one per date: "ladiesaflame.dailyReminder:2027-01-13". */
  id: string;
  dateKey: DateKey;
  hour: number;
  minute: number;
  /** The local moment it fires on this phone, as planned now. */
  at: Date;
  day: number;
  body: string;
  /** Date, time and text: an existing notification with the same key is kept. */
  key: string;
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The moment a local date and time happens. A time that does not exist on a
 * spring-forward day (e.g. 2:30 when clocks jump from 2:00 to 3:00) moves
 * forward by the jump; a time that happens twice on a fall-back day is the
 * first of the two.
 */
export function localMoment(dateKey: DateKey, hour: number, minute: number): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}

/** "Day 13: When God Gives You Another Chance" for that date's devotional. */
export function reminderBody(dateKey: DateKey): { day: number; body: string } {
  const day = dayNumberFor(dateKey);
  const title = getDevotional(day)?.title;
  return { day, body: title ? `Day ${day}: ${title}` : `Day ${day}` };
}

/**
 * The next `count` reminders: today's if its time is still ahead of `now`,
 * otherwise starting tomorrow. Empty when reminders are off.
 */
export function planReminders(
  settings: ReminderSettings,
  now: Date,
  count = REMINDER_WINDOW
): PlannedReminder[] {
  if (!settings.enabled || count <= 0) return [];
  const { hour, minute } = settings;
  const today = toDateKey(now);
  const first = localMoment(today, hour, minute).getTime() > now.getTime() ? today : addDays(today, 1);
  return Array.from({ length: count }, (_, i) => {
    const dateKey = addDays(first, i);
    const { day, body } = reminderBody(dateKey);
    const time = `${pad(hour)}:${pad(minute)}`;
    return {
      id: `${REMINDER_SOURCE}:${dateKey}`,
      dateKey,
      hour,
      minute,
      at: localMoment(dateKey, hour, minute),
      day,
      body,
      key: `${dateKey} ${time} ${body}`,
    };
  });
}

/** What we need to know about a notification that is already scheduled. */
export type ScheduledRef = { identifier: string; data?: Record<string, unknown> | null };

/** True only for notifications this module planned. */
export function isOurs(request: ScheduledRef): boolean {
  return request.data?.source === REMINDER_SOURCE;
}

/** The data each of our notifications carries. */
export function reminderData(plan: PlannedReminder): Record<string, string> {
  return { source: REMINDER_SOURCE, key: plan.key, url: REMINDER_URL };
}

/**
 * From what is scheduled to what is wanted: which of OUR notifications to
 * cancel (no longer wanted, changed, or duplicated) and which to add. Anyone
 * else's notifications are never in `cancel`.
 */
export function reconcile(
  existing: ScheduledRef[],
  wanted: PlannedReminder[]
): { cancel: string[]; add: PlannedReminder[] } {
  const wantedKeys = new Set(wanted.map((w) => w.key));
  const kept = new Set<string>();
  const cancel: string[] = [];
  for (const request of existing) {
    if (!isOurs(request)) continue;
    const key = request.data?.key;
    if (typeof key === 'string' && wantedKeys.has(key) && !kept.has(key)) {
      kept.add(key);
    } else {
      cancel.push(request.identifier);
    }
  }
  return { cancel, add: wanted.filter((w) => !kept.has(w.key)) };
}

/** The identifiers of all our notifications, for turning reminders off. */
export function ourIdentifiers(existing: ScheduledRef[]): string[] {
  return existing.filter(isOurs).map((r) => r.identifier);
}

/**
 * How a planned reminder is triggered. iOS: a one-off calendar trigger with
 * no time zone, so it fires at that local time in whatever zone the phone is
 * in. Android has no calendar trigger: a one-off date trigger at the moment
 * planned now (re-planned whenever the app opens).
 */
export type ReminderTrigger =
  | { kind: 'calendar'; year: number; month: number; day: number; hour: number; minute: number }
  | { kind: 'date'; timestamp: number; channelId: string };

export function reminderTrigger(plan: PlannedReminder, platform: 'ios' | 'android'): ReminderTrigger {
  if (platform === 'ios') {
    const [year, month, day] = plan.dateKey.split('-').map(Number);
    // iOS date components: month 1 to 12.
    return { kind: 'calendar', year, month, day, hour: plan.hour, minute: plan.minute };
  }
  return { kind: 'date', timestamp: plan.at.getTime(), channelId: REMINDER_CHANNEL.id };
}

/** What the permission state means for turning reminders on. */
export type PermissionOutcome = 'granted' | 'ask' | 'denied';

export type PermissionState = {
  granted: boolean;
  canAskAgain: boolean;
  /** iOS authorisation: 2 authorised, 3 provisional, 4 ephemeral. */
  iosStatus?: number;
};

export function permissionOutcome(state: PermissionState): PermissionOutcome {
  if (state.granted || state.iosStatus === 3 || state.iosStatus === 4) return 'granted';
  return state.canAskAgain ? 'ask' : 'denied';
}

/** The route a tapped notification asks for, if it is one of ours. */
export function routeForResponse(data: Record<string, unknown> | null | undefined): string | null {
  if (!data || data.source !== REMINDER_SOURCE) return null;
  return data.url === REMINDER_URL ? REMINDER_URL : null;
}
