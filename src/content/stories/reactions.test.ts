import {
  confirmReaction,
  kindsFromMine,
  mergeCounts,
  mineFromKinds,
  NONE_MINE,
  reactionA11yLabel,
  reactionDecision,
  toggleReaction,
  totalsA11y,
  undoReaction,
  visibleTotals,
  type ReactionState,
} from './reactions';

const start: ReactionState = { counts: { hearts: 12, prayers: 3, flames: 0 }, mine: NONE_MINE };

describe('toggleReaction', () => {
  it('turns a reaction on and adds one', () => {
    expect(toggleReaction(start, 'heart')).toEqual({
      counts: { hearts: 13, prayers: 3, flames: 0 },
      mine: { heart: true, pray: false, flame: false },
      on: true,
    });
  });

  it('turns it off and takes one away', () => {
    const on = toggleReaction(start, 'pray');
    expect(toggleReaction(on, 'pray')).toEqual({ ...start, on: false });
  });

  it('never goes below zero', () => {
    const odd: ReactionState = { counts: { hearts: 0, prayers: 0, flames: 0 }, mine: { ...NONE_MINE, flame: true } };
    expect(toggleReaction(odd, 'flame').counts.flames).toBe(0);
  });
});

describe('undoReaction', () => {
  it('puts back the state before the tap', () => {
    const t = toggleReaction(start, 'heart');
    expect(undoReaction(t, 'heart', t.on)).toEqual(start);
  });

  it('undoes only that reaction', () => {
    const a = toggleReaction(start, 'heart');
    const b = toggleReaction(a, 'flame');
    expect(undoReaction(b, 'heart', true)).toEqual({
      counts: { hearts: 12, prayers: 3, flames: 1 },
      mine: { heart: false, pray: false, flame: true },
    });
  });

  it('undoing an un-react adds it back', () => {
    const mineOn: ReactionState = { counts: { hearts: 5, prayers: 0, flames: 0 }, mine: { ...NONE_MINE, heart: true } };
    const t = toggleReaction(mineOn, 'heart');
    expect(undoReaction(t, 'heart', t.on)).toEqual(mineOn);
  });
});

describe('confirmReaction', () => {
  it('takes the server counts', () => {
    const t = toggleReaction(start, 'heart');
    expect(confirmReaction(t, 'heart', true, { hearts: 20, prayers: 4, flames: 1 })).toEqual({
      counts: { hearts: 20, prayers: 4, flames: 1 },
      mine: { heart: true, pray: false, flame: false },
    });
  });

  it('keeps another reaction’s pending change', () => {
    const a = toggleReaction(start, 'heart');
    const b = toggleReaction(a, 'flame'); // flame still saving
    const c = confirmReaction(b, 'heart', true, { hearts: 13, prayers: 3, flames: 0 }, ['heart', 'flame']);
    expect(c.counts).toEqual({ hearts: 13, prayers: 3, flames: 1 });
    expect(c.mine.flame).toBe(true);
  });
});

describe('mergeCounts', () => {
  it('cleans what came back', () => {
    expect(mergeCounts({ hearts: 2, prayers: -1, flames: 'x' })).toEqual({ hearts: 2, prayers: 0, flames: 0 });
    expect(mergeCounts(null)).toEqual({ hearts: 0, prayers: 0, flames: 0 });
  });
});

describe('my reactions', () => {
  it('reads kinds into flags and back', () => {
    const mine = mineFromKinds(['flame', 'heart', 'nonsense']);
    expect(mine).toEqual({ heart: true, pray: false, flame: true });
    expect(kindsFromMine(mine)).toEqual(['heart', 'flame']);
  });
});

describe('reactionDecision', () => {
  it('reacts when signed in, prompts guests, and does nothing without accounts', () => {
    expect(reactionDecision({ configured: true, signedIn: true })).toBe('react');
    expect(reactionDecision({ configured: true, signedIn: false })).toBe('prompt');
    expect(reactionDecision({ configured: false, signedIn: false })).toBe('none');
  });
});

describe('labels', () => {
  it('reads a pill', () => {
    expect(reactionA11yLabel('heart', 12, true)).toBe('Heart, 12. Selected');
    expect(reactionA11yLabel('pray', 3, false)).toBe('Praying hands, 3. Not selected');
  });

  it('shows only totals above zero', () => {
    expect(visibleTotals({ hearts: 2, prayers: 0, flames: 1 })).toEqual([
      { kind: 'heart', count: 2 },
      { kind: 'flame', count: 1 },
    ]);
    expect(totalsA11y({ hearts: 1, prayers: 2, flames: 0 })).toBe('1 heart, 2 praying hands');
    expect(totalsA11y({ hearts: 0, prayers: 0, flames: 0 })).toBe('');
  });
});
