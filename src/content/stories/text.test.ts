import { passageSegments, plainText } from './text';

describe('passageSegments', () => {
  it('marks KJV quotes as italic', () => {
    expect(passageSegments('He said, *Rejoice with me.* Then they ate.')).toEqual([
      { text: 'He said, ', italic: false },
      { text: 'Rejoice with me.', italic: true },
      { text: ' Then they ate.', italic: false },
    ]);
  });

  it('handles a quote at the start', () => {
    expect(passageSegments('*Hearken.* The sower.')).toEqual([
      { text: 'Hearken.', italic: true },
      { text: ' The sower.', italic: false },
    ]);
  });

  it('leaves an unmatched asterisk as text', () => {
    expect(passageSegments('A *broken quote')).toEqual([{ text: 'A *broken quote', italic: false }]);
  });

  it('gives plain text', () => {
    expect(plainText('He said, *Rejoice.*')).toBe('He said, Rejoice.');
  });
});
