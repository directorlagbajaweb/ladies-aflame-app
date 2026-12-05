import AsyncStorage from '@react-native-async-storage/async-storage';

import { NO_PROMPT_RECORD, parsePromptRecord, type PromptRecord } from '@/content/signupPrompt';

/*
 * The sign-up banner's counters (content/signupPrompt.ts), on this phone only:
 * never sent anywhere. Any failure reads as no record.
 */

export const SIGNUP_PROMPT_KEY = 'ladiesaflame.signupPrompt';

export async function loadPromptRecord(): Promise<PromptRecord> {
  try {
    const raw = await AsyncStorage.getItem(SIGNUP_PROMPT_KEY);
    return raw ? parsePromptRecord(JSON.parse(raw)) : NO_PROMPT_RECORD;
  } catch {
    return NO_PROMPT_RECORD;
  }
}

export async function savePromptRecord(record: PromptRecord): Promise<void> {
  try {
    await AsyncStorage.setItem(SIGNUP_PROMPT_KEY, JSON.stringify(record));
  } catch {
    // Not saved: at worst the banner shows again.
  }
}
