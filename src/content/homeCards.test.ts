import { journalCardText } from './homeCards';

describe('journalCardText', () => {
  const now = new Date(2027, 11, 5, 12).getTime();

  it('shows the date of the last entry', () => {
    expect(journalCardText(new Date(2027, 11, 3, 20).getTime(), now)).toEqual({
      title: 'Last entry',
      line: '3 December',
    });
  });

  it('says when there are no entries yet', () => {
    expect(journalCardText(null, now)).toEqual({ title: 'Your journal', line: 'No entries yet' });
  });

  it('shows no line while loading, so "No entries yet" never flashes', () => {
    expect(journalCardText(undefined, now)).toEqual({ title: 'Your journal' });
  });

  it('points to the app on web', () => {
    expect(journalCardText('web', now)).toEqual({
      title: 'Your journal',
      line: 'Your journal is in the app',
    });
  });
});
