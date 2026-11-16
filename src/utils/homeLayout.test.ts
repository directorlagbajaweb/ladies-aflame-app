import { HOME } from '@/constants/theme';
import { homeGradientHeight } from '@/utils/homeLayout';

describe('homeGradientHeight', () => {
  it('keeps the design height while the content is short', () => {
    expect(homeGradientHeight(0)).toBe(430);
    expect(homeGradientHeight(374)).toBe(430);
  });

  it('reaches 56px above taller content', () => {
    expect(homeGradientHeight(375)).toBe(431);
    expect(homeGradientHeight(900)).toBe(956);
    expect(homeGradientHeight(900.2)).toBe(901 + HOME.gradientAboveContent);
  });
});
