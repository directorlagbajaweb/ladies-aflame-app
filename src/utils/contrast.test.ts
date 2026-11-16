import { composite, contrastRatio, parseColor } from '@/utils/contrast';

describe('contrast', () => {
  it('parses hex and rgba', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#09090A')).toEqual({ r: 9, g: 9, b: 10, a: 1 });
    expect(parseColor('rgba(255, 255, 255, 0.12)')).toEqual({ r: 255, g: 255, b: 255, a: 0.12 });
    expect(() => parseColor('pink')).toThrow();
  });

  it('gives the known extremes', () => {
    expect(contrastRatio(['#000000'], ['#FFFFFF'])).toBeCloseTo(21, 5);
    expect(contrastRatio(['#777777'], ['#777777'])).toBeCloseTo(1, 5);
    // A well-known value: #767676 on white is 4.54:1.
    expect(contrastRatio(['#767676'], ['#FFFFFF'])).toBeCloseTo(4.54, 2);
  });

  it('is the same either way round', () => {
    expect(contrastRatio(['#FE349A'], ['#09090A'])).toBeCloseTo(contrastRatio(['#09090A'], ['#FE349A']), 10);
  });

  it('paints translucent layers over the ones below', () => {
    expect(composite('#000000', 'rgba(255,255,255,0.5)')).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    expect(() => composite('rgba(0,0,0,0.5)')).toThrow();
    // A translucent foreground lets the background through.
    expect(contrastRatio(['rgba(255,255,255,0)'], ['#09090A'])).toBeCloseTo(1, 5);
  });
});
