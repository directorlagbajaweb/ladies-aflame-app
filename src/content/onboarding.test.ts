import { LAST_SLIDE, nextSlide, pageLabel, previousSlide, SLIDES } from './onboarding';

describe('onboarding slides', () => {
  it('has three slides, each with a headline, body and button label', () => {
    expect(SLIDES).toHaveLength(3);
    for (const slide of SLIDES) {
      expect(slide.headline.trim()).not.toBe('');
      expect(slide.body.trim()).not.toBe('');
      expect(slide.button.trim()).not.toBe('');
    }
  });

  it('labels the buttons Next, Next, Begin', () => {
    expect(SLIDES.map((s) => s.button)).toEqual(['Next', 'Next', 'Begin']);
  });

  it('moves forward and back within the first and last slide', () => {
    expect(nextSlide(0)).toBe(1);
    expect(nextSlide(1)).toBe(2);
    expect(nextSlide(LAST_SLIDE)).toBe(LAST_SLIDE);
    expect(previousSlide(2)).toBe(1);
    expect(previousSlide(1)).toBe(0);
    expect(previousSlide(0)).toBe(0);
  });

  it('labels the page dots', () => {
    expect([0, 1, 2].map(pageLabel)).toEqual(['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3']);
  });
});
