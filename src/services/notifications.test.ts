import { REMINDER_SOURCE } from './reminderSchedule';

// reminderSchedule takes date keys from the streak module, which imports AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/*
 * The adapter against a fake expo-notifications that keeps a list of what is
 * scheduled. The fake starts with one notification that is not ours, which
 * must never be cancelled.
 */
type Request = { identifier: string; content: { data?: Record<string, unknown> }; trigger: unknown };
const mockState = {
  scheduled: [] as Request[],
  permission: { granted: false, canAskAgain: true, ios: { status: 0 } } as Record<string, unknown>,
  afterRequest: { granted: true, canAskAgain: false, ios: { status: 2 } } as Record<string, unknown>,
  calls: [] as string[],
  listener: null as null | ((r: unknown) => void),
  last: null as unknown,
};

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { CALENDAR: 'calendar', DATE: 'date' },
  AndroidImportance: { DEFAULT: 5 },
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async (id: string) => {
    mockState.calls.push(`channel:${id}`);
    return null;
  }),
  getPermissionsAsync: jest.fn(async () => mockState.permission),
  requestPermissionsAsync: jest.fn(async () => {
    mockState.calls.push('request');
    mockState.permission = mockState.afterRequest;
    return mockState.afterRequest;
  }),
  getAllScheduledNotificationsAsync: jest.fn(async () =>
    mockState.scheduled.map((r) => ({ ...r }))
  ),
  scheduleNotificationAsync: jest.fn(async (r: Request) => {
    // Like the native side: the same identifier replaces the old request.
    mockState.scheduled = mockState.scheduled.filter((s) => s.identifier !== r.identifier);
    mockState.scheduled.push(r);
    return r.identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockState.scheduled = mockState.scheduled.filter((s) => s.identifier !== id);
  }),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    mockState.scheduled = [];
  }),
  addNotificationResponseReceivedListener: jest.fn((l: (r: unknown) => void) => {
    mockState.listener = l;
    return { remove: () => (mockState.listener = null) };
  }),
  getLastNotificationResponse: jest.fn(() => mockState.last),
  clearLastNotificationResponse: jest.fn(() => {
    mockState.last = null;
  }),
}));

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import * as N from './notifications';

const FOREIGN: Request = { identifier: 'not-ours', content: { data: { source: 'x' } }, trigger: null };
const ON = { enabled: true, hour: 6, minute: 0 };
const NOW = new Date(2027, 0, 13, 5);
const ours = () => mockState.scheduled.filter((r) => r.content.data?.source === REMINDER_SOURCE);

beforeEach(() => {
  mockState.scheduled = [FOREIGN];
  mockState.permission = { granted: false, canAskAgain: true, ios: { status: 0 } };
  mockState.afterRequest = { granted: true, canAskAgain: false, ios: { status: 2 } };
  mockState.calls = [];
  mockState.listener = null;
  mockState.last = null;
  jest.clearAllMocks();
});

describe('turning reminders on (iOS)', () => {
  it('asks once, for alerts and sound only, then schedules 30 calendar triggers', async () => {
    expect(await N.turnRemindersOn(ON, NOW)).toBe('on');
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledWith({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    expect(ours()).toHaveLength(30);
    expect(ours()[0]).toMatchObject({
      identifier: `${REMINDER_SOURCE}:2027-01-13`,
      content: {
        title: "Today's devotional",
        body: 'Day 13: When God Gives You Another Chance',
        data: { source: REMINDER_SOURCE, url: '/today' },
      },
      trigger: { type: 'calendar', repeats: false, year: 2027, month: 1, day: 13, hour: 6, minute: 0 },
    });
    expect(mockState.scheduled).toContainEqual(FOREIGN);
  });

  it('does not ask again when already allowed', async () => {
    mockState.permission = { granted: true, canAskAgain: true, ios: { status: 2 } };
    expect(await N.turnRemindersOn(ON, NOW)).toBe('on');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('schedules nothing when the person refuses', async () => {
    mockState.afterRequest = { granted: false, canAskAgain: false, ios: { status: 1 } };
    expect(await N.turnRemindersOn(ON, NOW)).toBe('denied');
    expect(ours()).toHaveLength(0);
    expect(mockState.scheduled).toEqual([FOREIGN]);
  });

  it('does not ask when the system will not show the prompt again', async () => {
    mockState.permission = { granted: false, canAskAgain: false, ios: { status: 1 } };
    expect(await N.turnRemindersOn(ON, NOW)).toBe('denied');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(await N.notificationsBlocked()).toBe(true);
  });

  it('reports a failure to schedule', async () => {
    mockState.permission = { granted: true, canAskAgain: true };
    (Notifications.scheduleNotificationAsync as jest.Mock).mockRejectedValueOnce(new Error('x'));
    expect(await N.turnRemindersOn(ON, NOW)).toBe('failed');
  });
});

describe('turning off and re-planning', () => {
  beforeEach(async () => {
    mockState.permission = { granted: true, canAskAgain: true, ios: { status: 2 } };
    await N.turnRemindersOn(ON, NOW);
  });

  it('turning off cancels ours only, never everything', async () => {
    await N.turnRemindersOff();
    expect(mockState.scheduled).toEqual([FOREIGN]);
    expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });

  it('re-planning the same day changes nothing', async () => {
    jest.clearAllMocks();
    expect(await N.syncReminders(ON, NOW)).toBe('synced');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('a new time replaces the window', async () => {
    await N.syncReminders({ ...ON, hour: 21, minute: 30 }, NOW);
    expect(ours()).toHaveLength(30);
    expect(ours().every((r) => (r.trigger as { hour: number }).hour === 21)).toBe(true);
    expect(mockState.scheduled).toContainEqual(FOREIGN);
  });

  it('re-plans run one at a time, so overlapping calls never duplicate', async () => {
    mockState.scheduled = [FOREIGN];
    await Promise.all([
      N.syncReminders(ON, NOW),
      N.syncReminders(ON, NOW),
      N.syncReminders({ ...ON, hour: 7 }, NOW),
      N.syncReminders(ON, NOW),
    ]);
    expect(ours()).toHaveLength(30);
    expect(new Set(ours().map((r) => r.content.data?.key)).size).toBe(30);
  });

  it('cancels ours and reports it when notifications were turned off in Settings', async () => {
    mockState.permission = { granted: false, canAskAgain: false, ios: { status: 1 } };
    expect(await N.syncReminders(ON, NOW)).toBe('permissionLost');
    expect(mockState.scheduled).toEqual([FOREIGN]);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('a saved "off" cancels ours', async () => {
    expect(await N.syncReminders({ ...ON, enabled: false }, NOW)).toBe('off');
    expect(mockState.scheduled).toEqual([FOREIGN]);
  });
});

describe('tapping a reminder', () => {
  const response = (data: Record<string, unknown>, identifier = 'a', date = 1, action?: string) => ({
    actionIdentifier: action ?? 'expo.modules.notifications.actions.DEFAULT',
    notification: { date, request: { identifier, content: { data } } },
  });
  const OURS = { source: REMINDER_SOURCE, url: '/today' };

  it('opens Read when the tap launched the app, once', () => {
    mockState.last = response(OURS);
    const open = jest.fn();
    const stop = N.subscribeToReminderTaps(open);
    // The same response arriving again through the listener is ignored.
    mockState.listener?.(response(OURS));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('/today');
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
    stop();
    expect(mockState.listener).toBeNull();
  });

  it('opens Read for a tap while the app runs, and ignores other notifications', () => {
    const open = jest.fn();
    const stop = N.subscribeToReminderTaps(open);
    mockState.listener?.(response({ source: 'other', url: '/today' }, 'b'));
    mockState.listener?.(response(OURS, 'c', 1, 'dismiss'));
    mockState.listener?.(response(OURS, 'd', 5));
    expect(open.mock.calls).toEqual([['/today']]);
    stop();
  });
});

describe('Android', () => {
  it('creates the "Daily devotional" channel before asking, and uses date triggers on it', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    try {
      expect(await N.turnRemindersOn(ON, NOW)).toBe('on');
      expect(mockState.calls.slice(0, 2)).toEqual(['channel:daily-devotional', 'request']);
      expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('daily-devotional', {
        name: 'Daily devotional',
        importance: 5,
      });
      expect(ours()[0].trigger).toEqual({
        type: 'date',
        date: new Date(2027, 0, 13, 6, 0).getTime(),
        channelId: 'daily-devotional',
      });
    } finally {
      Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
    }
  });
});

describe('web', () => {
  it('does nothing at all', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      expect(N.remindersSupported()).toBe(false);
      expect(await N.turnRemindersOn(ON, NOW)).toBe('unavailable');
      expect(await N.syncReminders(ON, NOW)).toBe('unavailable');
      expect(await N.notificationsBlocked()).toBe(false);
      N.setUpNotificationDisplay();
      expect(N.subscribeToReminderTaps(jest.fn())).toEqual(expect.any(Function));
      expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
      expect(Notifications.setNotificationHandler).not.toHaveBeenCalled();
      expect(Notifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
    }
  });
});
