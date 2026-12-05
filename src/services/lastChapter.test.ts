import AsyncStorage from '@react-native-async-storage/async-storage';

import { LAST_CHAPTER_KEY, loadLastChapter, parseLastChapter, saveLastChapter } from './lastChapter';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(() => AsyncStorage.clear());

describe('last chapter', () => {
  it('saves and loads a chapter', async () => {
    await saveLastChapter({ book: 'JHN', chapter: 3 });
    expect(await AsyncStorage.getItem(LAST_CHAPTER_KEY)).toBe('{"book":"JHN","chapter":3}');
    expect(await loadLastChapter()).toEqual({ book: 'JHN', chapter: 3 });
  });

  it('is null with nothing saved', async () => {
    expect(await loadLastChapter()).toBeNull();
  });

  it('is null for an unknown book', () => {
    expect(parseLastChapter('{"book":"XYZ","chapter":1}')).toBeNull();
    expect(parseLastChapter('{"book":"jhn","chapter":1}')).toBeNull();
    expect(parseLastChapter('{"chapter":1}')).toBeNull();
  });

  it('is null for a chapter the book does not have', () => {
    expect(parseLastChapter('{"book":"JHN","chapter":22}')).toBeNull();
    expect(parseLastChapter('{"book":"JHN","chapter":0}')).toBeNull();
    expect(parseLastChapter('{"book":"JHN","chapter":2.5}')).toBeNull();
    expect(parseLastChapter('{"book":"JHN","chapter":"3"}')).toBeNull();
    expect(parseLastChapter('{"book":"JHN","chapter":21}')).toEqual({ book: 'JHN', chapter: 21 });
  });

  it('is null for damaged JSON', async () => {
    for (const raw of ['{', 'null', '[]', '"JHN 3"', '42']) {
      expect(parseLastChapter(raw)).toBeNull();
    }
    await AsyncStorage.setItem(LAST_CHAPTER_KEY, 'not json');
    expect(await loadLastChapter()).toBeNull();
  });

  it('is null when storage fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await loadLastChapter()).toBeNull();
  });
});
