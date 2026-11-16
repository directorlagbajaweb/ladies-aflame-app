import { countLabel, unreadableNotice } from '@/content/journalMessages';

describe('countLabel (readable entries only)', () => {
  it.each([
    [0, 'No reflections yet'],
    [1, '1 reflection'],
    [2, '2 reflections'],
    [37, '37 reflections'],
  ])('%i -> %s', (n, label) => {
    expect(countLabel(n)).toBe(label);
  });
});

describe('unreadableNotice', () => {
  it('shows nothing when every entry can be read', () => {
    expect(unreadableNotice(0, 5)).toBeNull();
    expect(unreadableNotice(0, 0)).toBeNull();
  });

  it('some readable: counts the unreadable ones and points to the others', () => {
    expect(unreadableNotice(3, 2)).toEqual({
      title: "3 entries couldn't be opened",
      body: 'This can happen after a phone is restored from a backup. Your other entries are shown below.',
    });
  });

  it('uses the singular for one entry', () => {
    expect(unreadableNotice(1, 4)?.title).toBe("1 entry couldn't be opened");
  });

  it('none readable: says they are still stored', () => {
    expect(unreadableNotice(1, 0)).toEqual({
      title: "Your entries couldn't be opened",
      body: 'This can happen after a phone is restored from a backup. They are still stored on this phone.',
    });
    expect(unreadableNotice(6, 0)?.title).toBe("Your entries couldn't be opened");
  });
});
