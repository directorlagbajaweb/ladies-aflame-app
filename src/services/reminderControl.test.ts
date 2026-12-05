import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadReminder, saveReminder } from './reminder';
import { setReminderTime, setRemindersEnabled, syncSavedReminders } from './reminderControl';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockNotifications = {
  turnRemindersOn: jest.fn(),
  turnRemindersOff: jest.fn(async () => {}),
  syncReminders: jest.fn(),
};
jest.mock('./notifications', () => ({
  turnRemindersOn: (...a: unknown[]) => mockNotifications.turnRemindersOn(...a),
  turnRemindersOff: () => mockNotifications.turnRemindersOff(),
  syncReminders: (...a: unknown[]) => mockNotifications.syncReminders(...a),
}));

const OFF = { enabled: false, hour: 6, minute: 0 };
const ON = { ...OFF, enabled: true };

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('setRemindersEnabled', () => {
  it('saves "on" only when reminders were scheduled', async () => {
    mockNotifications.turnRemindersOn.mockResolvedValueOnce('on');
    expect(await setRemindersEnabled(OFF, true)).toEqual({ settings: ON, result: 'on' });
    expect(await loadReminder()).toEqual(ON);
  });

  it.each(['denied', 'failed', 'unavailable'])('stays off when turning on is %s', async (result) => {
    mockNotifications.turnRemindersOn.mockResolvedValueOnce(result);
    expect(await setRemindersEnabled(OFF, true)).toEqual({ settings: OFF, result });
    expect(await loadReminder()).toEqual(OFF);
  });

  it('switching off saves "off" and cancels our reminders', async () => {
    await saveReminder(ON);
    expect(await setRemindersEnabled(ON, false)).toEqual({ settings: OFF, result: 'off' });
    expect(mockNotifications.turnRemindersOff).toHaveBeenCalledTimes(1);
    expect(await loadReminder()).toEqual(OFF);
  });
});

describe('setReminderTime', () => {
  it('saves the time and re-plans while on', async () => {
    mockNotifications.syncReminders.mockResolvedValueOnce('synced');
    expect(await setReminderTime(ON, 21, 30)).toEqual({ enabled: true, hour: 21, minute: 30 });
    expect(mockNotifications.syncReminders).toHaveBeenCalledWith({ enabled: true, hour: 21, minute: 30 });
    expect(await loadReminder()).toEqual({ enabled: true, hour: 21, minute: 30 });
  });

  it('only saves the time while off', async () => {
    expect(await setReminderTime(OFF, 7, 5)).toEqual({ enabled: false, hour: 7, minute: 5 });
    expect(mockNotifications.syncReminders).not.toHaveBeenCalled();
  });

  it('turns the switch off if notifications were turned off in Settings', async () => {
    mockNotifications.syncReminders.mockResolvedValueOnce('permissionLost');
    expect(await setReminderTime(ON, 7, 0)).toEqual({ enabled: false, hour: 7, minute: 0 });
    expect(await loadReminder()).toEqual({ enabled: false, hour: 7, minute: 0 });
  });
});

describe('syncSavedReminders (launch and foreground)', () => {
  it('re-plans from the saved settings', async () => {
    await saveReminder(ON);
    mockNotifications.syncReminders.mockResolvedValueOnce('synced');
    expect(await syncSavedReminders()).toEqual(ON);
    expect(mockNotifications.syncReminders).toHaveBeenCalledWith(ON);
  });

  it('saves the switch as off when permission was removed in Settings', async () => {
    await saveReminder(ON);
    mockNotifications.syncReminders.mockResolvedValueOnce('permissionLost');
    expect(await syncSavedReminders()).toEqual(OFF);
    expect(await loadReminder()).toEqual(OFF);
  });
});
