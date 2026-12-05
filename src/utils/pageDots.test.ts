import { dotShapes, dotsRowWidth } from './pageDots';

const S = { dot: 8, active: 24, gap: 8 };

describe('page dots', () => {
  it('lays out a whole page as before: the pill on the current page, dots one gap apart', () => {
    expect(dotShapes(0, 3, S)).toEqual([
      { x: 0, width: 24, active: 1 },
      { x: 32, width: 8, active: 0 },
      { x: 48, width: 8, active: 0 },
    ]);
    expect(dotShapes(1, 3, S)).toEqual([
      { x: 0, width: 8, active: 0 },
      { x: 16, width: 24, active: 1 },
      { x: 48, width: 8, active: 0 },
    ]);
    expect(dotShapes(2, 3, S).map((d) => d.x)).toEqual([0, 16, 32]);
  });

  it('keeps the row the same width on every page', () => {
    expect(dotsRowWidth(3, S)).toBe(56);
    for (const pos of [0, 0.5, 1, 1.25, 2]) {
      const last = dotShapes(pos, 3, S)[2];
      expect(last.x + last.width).toBeCloseTo(56);
    }
    expect(dotsRowWidth(0, S)).toBe(0);
  });

  it('glides smoothly: half way, the pill width is shared and nothing overlaps', () => {
    const half = dotShapes(0.5, 3, S);
    expect(half[0].width).toBe(16);
    expect(half[1].width).toBe(16);
    expect(half[0].active + half[1].active).toBe(1);
    for (let pos = 0; pos <= 2; pos += 0.05) {
      const d = dotShapes(pos, 3, S);
      for (let i = 1; i < d.length; i++) {
        expect(d[i].x - (d[i - 1].x + d[i - 1].width)).toBeCloseTo(S.gap);
      }
    }
  });

  it('moves every dot only a little for a small step of the glide', () => {
    const a = dotShapes(0.4, 3, S);
    const b = dotShapes(0.45, 3, S);
    a.forEach((d, i) => {
      expect(Math.abs(b[i].x - d.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(b[i].width - d.width)).toBeLessThanOrEqual(1);
    });
  });
});
