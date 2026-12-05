import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import type { ReminderSettings } from './reminder';
import {
  ourIdentifiers,
  permissionOutcome,
  planReminders,
  reconcile,
  REMINDER_CHANNEL,
  REMINDER_TITLE,
  reminderData,
  reminderTrigger,
  routeForResponse,
  type PermissionOutcome,
  type PlannedReminder,
  type ScheduledRef,
} from './reminderSchedule';

/*
 * The only file that talks to expo-notifications. Local notifications only:
 * no push, no server, nothing sent anywhere. The planning itself is pure and
 * tested in reminderSchedule.ts. Web has no reminders: every call here does
 * nothing there.
 *
 * Changes to what is scheduled run one at a time, so a quick toggle, a time
 * change and a return to the foreground can never interleave and duplicate.
 */

/** iPhone and Android only; read when called. */
export function remindersSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

let queue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

/** Shows our reminders even while the app is open. Call once, at start-up. */
export function setUpNotificationDisplay(): void {
  if (!remindersSupported()) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android: the "Daily devotional" channel. It must exist before Android 13+ will ask. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL.id, {
    name: REMINDER_CHANNEL.name,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function readPermission(): Promise<PermissionOutcome> {
  const status = await Notifications.getPermissionsAsync();
  return permissionOutcome({
    granted: status.granted,
    canAskAgain: status.canAskAgain,
    iosStatus: status.ios?.status,
  });
}

async function scheduledRefs(): Promise<ScheduledRef[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.map((r) => ({ identifier: r.identifier, data: r.content.data }));
}

function toTrigger(plan: PlannedReminder): Notifications.NotificationTriggerInput {
  const t = reminderTrigger(plan, Platform.OS === 'ios' ? 'ios' : 'android');
  if (t.kind === 'calendar') {
    const { kind: _kind, ...components } = t;
    return {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      repeats: false,
      ...components,
    };
  }
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: t.timestamp,
    channelId: t.channelId,
  };
}

async function cancelOurs(): Promise<void> {
  for (const id of ourIdentifiers(await scheduledRefs())) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

async function applyPlan(settings: ReminderSettings, now: Date): Promise<void> {
  const { cancel, add } = reconcile(await scheduledRefs(), planReminders(settings, now));
  for (const id of cancel) await Notifications.cancelScheduledNotificationAsync(id);
  for (const plan of add) {
    await Notifications.scheduleNotificationAsync({
      identifier: plan.id,
      content: {
        title: REMINDER_TITLE,
        body: plan.body,
        data: reminderData(plan),
        sound: 'default',
      },
      trigger: toTrigger(plan),
    });
  }
}

export type TurnOnResult = 'on' | 'denied' | 'failed' | 'unavailable';

/**
 * Turning the switch on: asks for permission if it hasn't been refused yet
 * (iOS: alerts and sound only, no badge), then schedules. Refused: nothing
 * is scheduled and the caller shows how to allow notifications in Settings.
 */
export function turnRemindersOn(settings: ReminderSettings, now = new Date()): Promise<TurnOnResult> {
  if (!remindersSupported()) return Promise.resolve('unavailable');
  return oneAtATime(async () => {
    try {
      await ensureChannel();
      let outcome = await readPermission();
      if (outcome === 'ask') {
        const asked = await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: false },
        });
        outcome = permissionOutcome({
          granted: asked.granted,
          canAskAgain: false,
          iosStatus: asked.ios?.status,
        });
      }
      if (outcome !== 'granted') {
        await cancelOurs();
        return 'denied';
      }
      await applyPlan({ ...settings, enabled: true }, now);
      return 'on';
    } catch {
      return 'failed';
    }
  });
}

/** Turning the switch off: cancels our reminders, and nothing else. */
export function turnRemindersOff(): Promise<void> {
  if (!remindersSupported()) return Promise.resolve();
  return oneAtATime(() => cancelOurs().catch(() => {}));
}

export type SyncResult = 'off' | 'synced' | 'permissionLost' | 'failed' | 'unavailable';

/**
 * Re-plans the rolling window: on launch, on return to the foreground and
 * when the time changes. If notifications were turned off in Settings, our
 * reminders are cancelled and 'permissionLost' tells the caller to save the
 * switch as off. Never asks for permission.
 */
export function syncReminders(settings: ReminderSettings, now = new Date()): Promise<SyncResult> {
  if (!remindersSupported()) return Promise.resolve('unavailable');
  return oneAtATime(async () => {
    try {
      if (!settings.enabled) {
        await cancelOurs();
        return 'off';
      }
      if ((await readPermission()) !== 'granted') {
        await cancelOurs();
        return 'permissionLost';
      }
      await ensureChannel();
      await applyPlan(settings, now);
      return 'synced';
    } catch {
      return 'failed';
    }
  });
}

/**
 * True when notifications are off for this app and the system will not ask
 * again: only the phone's Settings can turn them back on.
 */
export async function notificationsBlocked(): Promise<boolean> {
  if (!remindersSupported()) return false;
  try {
    return (await readPermission()) === 'denied';
  } catch {
    return false;
  }
}

// Taps already acted on, so a response is never handled twice (for example
// by the start-up check and by the listener).
const handledTaps = new Set<string>();

/**
 * Calls `open` with the route of a tapped reminder: one that opened the app
 * from closed (the last response, checked now) and every later tap while the
 * app runs. Other notifications are ignored. Returns the unsubscribe.
 */
export function subscribeToReminderTaps(open: (route: string) => void): () => void {
  if (!remindersSupported()) return () => {};
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { request, date } = response.notification;
    const route = routeForResponse(request.content.data);
    const tap = `${request.identifier}@${date}`;
    if (!route || handledTaps.has(tap)) return;
    handledTaps.add(tap);
    Notifications.clearLastNotificationResponse();
    open(route);
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => subscription.remove();
}
