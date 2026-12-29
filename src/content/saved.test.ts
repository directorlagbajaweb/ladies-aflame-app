import { saveLabel, SAVED_PREVIEW, savedPreview } from './saved';

describe('savedPreview', () => {
  const items = Array.from({ length: SAVED_PREVIEW + 2 }, (_, i) => i);

  it('shows everything, with no link, when it all fits', () => {
    expect(savedPreview(items.slice(0, SAVED_PREVIEW), false)).toEqual({ shown: items.slice(0, SAVED_PREVIEW) });
  });

  it('shows the first few until Show all, then all of them', () => {
    expect(savedPreview(items, false)).toEqual({
      shown: items.slice(0, SAVED_PREVIEW),
      action: `Show all ${items.length}`,
    });
    expect(savedPreview(items, true)).toEqual({ shown: items, action: 'Show less' });
  });
});

it('says what a tap will do', () => {
  expect(saveLabel('John 3:16', false)).toBe('Save John 3:16');
  expect(saveLabel('John 3:16', true)).toBe('Remove John 3:16 from your saves');
});
