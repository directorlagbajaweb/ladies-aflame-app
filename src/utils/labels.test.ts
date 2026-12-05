import { infoCardLabel, pageDotsLabel } from '@/utils/labels';

describe('screen reader labels', () => {
  it('reads page dots as "Page N of M"', () => {
    expect([0, 1, 2].map((i) => pageDotsLabel(i, 3))).toEqual([
      'Page 1 of 3',
      'Page 2 of 3',
      'Page 3 of 3',
    ]);
  });

  it('reads an info card as caption, title and line', () => {
    expect(infoCardLabel('Bible', 'John 3', 'Pick up where you left off')).toBe(
      'Bible, John 3, Pick up where you left off'
    );
    expect(infoCardLabel('Journal', 'No entries yet')).toBe('Journal, No entries yet');
    expect(infoCardLabel('Journal', 'Last entry', '  ')).toBe('Journal, Last entry');
  });
});
