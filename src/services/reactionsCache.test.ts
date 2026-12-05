import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearSavedReactions, loadSavedReactions, saveReactions, saveStoryReactions } from '@/services/reactionsCache';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(() => AsyncStorage.clear());

describe('reactionsCache', () => {
  it('keeps each account’s reactions apart', async () => {
    await saveReactions('user-1', { s1: ['heart'] });
    await saveReactions('user-2', { s1: ['flame'] });
    expect(await loadSavedReactions('user-1')).toEqual({ s1: ['heart'] });
    expect(await loadSavedReactions('user-2')).toEqual({ s1: ['flame'] });
  });

  it('updates one story', async () => {
    await saveReactions('user-1', { s1: ['heart'], s2: ['pray'] });
    await saveStoryReactions('user-1', 's1', ['heart', 'flame']);
    expect(await loadSavedReactions('user-1')).toEqual({ s1: ['heart', 'flame'], s2: ['pray'] });
  });

  it('drops anything that isn’t a reaction', async () => {
    await AsyncStorage.setItem('ladiesaflame.stories.reactions.user-1', JSON.stringify({ s1: ['heart', 'like'], s2: 'x' }));
    expect(await loadSavedReactions('user-1')).toEqual({ s1: ['heart'] });
  });

  it('clears every account’s reactions and nothing else', async () => {
    await saveReactions('user-1', { s1: ['heart'] });
    await saveReactions('user-2', { s1: ['flame'] });
    await AsyncStorage.setItem('ladiesaflame.stories.index', '{}');
    await clearSavedReactions();
    expect(await loadSavedReactions('user-1')).toEqual({});
    expect(await AsyncStorage.getItem('ladiesaflame.stories.index')).toBe('{}');
  });
});
