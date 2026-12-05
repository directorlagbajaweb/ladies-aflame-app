import AsyncStorage from '@react-native-async-storage/async-storage';

import { addDays } from '@/services/streak';
import { loadPromptRecord, savePromptRecord, SIGNUP_PROMPT_KEY } from '@/services/signupPromptStore';

import {
  countedDayCount,
  NO_PROMPT_RECORD,
  parsePromptRecord,
  PROMPT_GAP_DAYS,
  PROMPT_MAX_SHOWINGS,
  promptDecision,
  recordClosed,
  recordShown,
  SIGNUP_PROMPT_MESSAGE,
  type PromptInput,
  type PromptRecord,
} from './signupPrompt';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const TODAY = '2027-01-10';
const THREE = ['2027-01-07', '2027-01-08', '2027-01-09'];

const input = (over: Partial<PromptInput> = {}): PromptInput => ({
  configured: true,
  signedIn: false,
  guest: true,
  countedDays: THREE,
  record: NO_PROMPT_RECORD,
  today: TODAY,
  ...over,
});

it('says the agreed words', () => {
  expect(SIGNUP_PROMPT_MESSAGE).toBe('Keep your streak safe on any phone.');
});

describe('who sees it', () => {
  it('shows for a guest with 3 counted days', () => {
    expect(promptDecision(input())).toBe('new');
  });

  it('never when signed in, even with the guest flag still set', () => {
    expect(promptDecision(input({ signedIn: true }))).toBe('hide');
    expect(promptDecision(input({ signedIn: true, guest: false }))).toBe('hide');
    // Even mid-showing.
    const open = recordShown(NO_PROMPT_RECORD, TODAY);
    expect(promptDecision(input({ signedIn: true, record: open }))).toBe('hide');
  });

  it('never without "Maybe later"', () => {
    expect(promptDecision(input({ guest: false }))).toBe('hide');
  });

  it('never when accounts are unavailable', () => {
    expect(promptDecision(input({ configured: false }))).toBe('hide');
    const open = recordShown(NO_PROMPT_RECORD, TODAY);
    expect(promptDecision(input({ configured: false, record: open }))).toBe('hide');
  });
});

describe('the 3-day rule', () => {
  it('waits for days counted on 3 different dates', () => {
    expect(promptDecision(input({ countedDays: [] }))).toBe('hide');
    expect(promptDecision(input({ countedDays: ['2027-01-08', '2027-01-09'] }))).toBe('hide');
    // The same day twice is one day.
    expect(promptDecision(input({ countedDays: ['2027-01-08', '2027-01-09', '2027-01-09'] }))).toBe('hide');
    expect(promptDecision(input({ countedDays: ['2027-01-01', '2027-01-05', TODAY] }))).toBe('new');
  });

  it('ignores junk and future dates', () => {
    expect(countedDayCount(['2027-01-08', 'junk', '2027-02-30', 7, '2027-01-11'], TODAY)).toBe(1);
    expect(promptDecision(input({ countedDays: ['2027-01-08', '2027-01-09', '2027-01-11'] }))).toBe('hide');
  });
});

describe('a showing', () => {
  it('stays for the rest of the day until closed', () => {
    const open = recordShown(NO_PROMPT_RECORD, TODAY);
    expect(open).toEqual({ shown: 1, lastShown: TODAY, closed: false });
    expect(promptDecision(input({ record: open }))).toBe('continue');
    expect(promptDecision(input({ record: recordClosed(open) }))).toBe('hide');
  });

  it('closing counts as shown', () => {
    const closed = recordClosed(recordShown(NO_PROMPT_RECORD, TODAY));
    expect(closed.shown).toBe(1);
  });
});

describe('the 7-day gap', () => {
  const shownOn = (day: string, closed = true): PromptRecord => ({ shown: 1, lastShown: day, closed });

  it('waits 7 days after a showing', () => {
    const start = '2027-01-03';
    for (let gap = 1; gap < PROMPT_GAP_DAYS; gap += 1) {
      expect(promptDecision(input({ today: addDays(start, gap), record: shownOn(start) }))).toBe('hide');
    }
    expect(promptDecision(input({ today: addDays(start, PROMPT_GAP_DAYS), record: shownOn(start) }))).toBe('new');
  });

  it('an unclosed showing from an earlier day is over too: the gap applies', () => {
    expect(promptDecision(input({ record: shownOn('2027-01-09', false) }))).toBe('hide');
  });

  it('a clock set back waits for the gap from the later date', () => {
    expect(promptDecision(input({ record: shownOn('2027-02-01') }))).toBe('hide');
  });
});

describe('the 3-times cap', () => {
  it('shows at most 3 times in total', () => {
    let record = NO_PROMPT_RECORD;
    let today = TODAY;
    const days: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const d = promptDecision(input({ record, today }));
      if (d === 'new') {
        record = recordClosed(recordShown(record, today));
        days.push(today);
      }
      today = addDays(today, PROMPT_GAP_DAYS);
    }
    expect(days).toHaveLength(PROMPT_MAX_SHOWINGS);
    expect(days).toEqual([TODAY, addDays(TODAY, 7), addDays(TODAY, 14)]);
  });

  it('the third showing still stays open for its day', () => {
    const record: PromptRecord = { shown: 3, lastShown: TODAY, closed: false };
    expect(promptDecision(input({ record }))).toBe('continue');
    expect(promptDecision(input({ record, today: addDays(TODAY, 30) }))).toBe('hide');
  });
});

describe('saved counters', () => {
  beforeEach(() => AsyncStorage.clear());

  it('reads back what was saved', async () => {
    expect(await loadPromptRecord()).toEqual(NO_PROMPT_RECORD);
    const record = recordShown(NO_PROMPT_RECORD, TODAY);
    await savePromptRecord(record);
    expect(await loadPromptRecord()).toEqual(record);
  });

  it('treats broken or odd values as no record', async () => {
    await AsyncStorage.setItem(SIGNUP_PROMPT_KEY, 'not json');
    expect(await loadPromptRecord()).toEqual(NO_PROMPT_RECORD);
    expect(parsePromptRecord({ shown: -2, lastShown: 'soon', closed: 'yes' })).toEqual(NO_PROMPT_RECORD);
    expect(parsePromptRecord({ shown: 2.5, lastShown: TODAY, closed: true })).toEqual({
      shown: 0,
      lastShown: TODAY,
      closed: true,
    });
  });
});
