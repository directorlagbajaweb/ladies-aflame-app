import {
  fitSlideImage,
  FLAME_STEP,
  LAST_STEP,
  NEXT_LABEL,
  nextStep,
  pageLabel,
  previousStep,
  SLIDE_IMAGE,
  slideImageHeight,
  SLIDES,
  stepAnnouncement,
  STEPS,
} from './onboarding';
import { IMAGE_SLOTS } from './imageSlots';

describe('onboarding steps', () => {
  it('has three slides, then the flame step', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['slide1', 'slide2', 'slide3', 'flame']);
    expect(SLIDES).toHaveLength(3);
    expect(STEPS[LAST_STEP]).toBe(FLAME_STEP);
  });

  it('has the agreed slide text', () => {
    expect(SLIDES.map((s) => [s.heading, s.body])).toEqual([
      [
        'Where every day begins with His Word.',
        'One verse, one reflection and one prayer each day, for every day of 2027.',
      ],
      [
        'Your words. Your prayers. Just you and God.',
        'A private journal that stays on your phone. Write freely. Only you can read it.',
      ],
      [
        'The whole Bible, always with you.',
        'The complete King James Bible, searchable and available offline.',
      ],
    ]);
  });

  it('puts the image on top for slides 1 and 3, at the bottom for slide 2, each in its own slot', () => {
    expect(SLIDES.map((s) => s.layout)).toEqual(['imageTop', 'imageBottom', 'imageTop']);
    expect(SLIDES.map((s) => s.image)).toEqual(['onboarding-1', 'onboarding-2', 'onboarding-3']);
    for (const s of SLIDES) expect(IMAGE_SLOTS[s.image]).toBeDefined();
  });

  it('has a flame step with a heading and one line of body text', () => {
    expect(FLAME_STEP.heading).toBe('Light your flame');
    expect(FLAME_STEP.body.trim()).not.toBe('');
    expect(FLAME_STEP.body).not.toContain('\n');
  });

  it('moves forward to the flame step and back to the first slide, stopping at each end', () => {
    expect([0, 1, 2, 3].map(nextStep)).toEqual([1, 2, 3, 3]);
    expect([0, 1, 2, 3].map(previousStep)).toEqual([0, 0, 1, 2]);
  });

  it('labels the arrow Next on every slide, including the third (it opens the flame step)', () => {
    expect(NEXT_LABEL).toBe('Next');
    expect(STEPS[nextStep(2)].kind).toBe('flame');
  });

  it('labels the page dots on the slides only', () => {
    expect([0, 1, 2, 3].map(pageLabel)).toEqual(['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3', null]);
  });

  it('announces each step', () => {
    expect(stepAnnouncement(0)).toBe('Where every day begins with His Word. Page 1 of 3');
    expect(stepAnnouncement(2)).toBe('The whole Bible, always with you. Page 3 of 3');
    expect(stepAnnouncement(3)).toBe('Light your flame');
  });

  it('shrinks the slide image as text grows, never below the minimum', () => {
    expect(slideImageHeight(800, 1)).toBe(Math.round(800 * SLIDE_IMAGE.share));
    expect(slideImageHeight(800, 2)).toBe(Math.round(800 * SLIDE_IMAGE.shareLargeText));
    expect(slideImageHeight(800, 3.12)).toBe(slideImageHeight(800, 2));
    expect(slideImageHeight(800, 1.5)).toBeLessThan(slideImageHeight(800, 1));
    expect(slideImageHeight(400, 3)).toBe(SLIDE_IMAGE.min);
  });

  it('shortens the image so the slide fits, but never below the minimum', () => {
    // Room to spare: the full height.
    expect(fitSlideImage(340, 560, 180)).toBe(340);
    // Tight: what is left after the text.
    expect(fitSlideImage(340, 560, 260)).toBe(300);
    // Text taller than the screen: the minimum, and the slide scrolls.
    expect(fitSlideImage(340, 560, 900)).toBe(SLIDE_IMAGE.min);
    // Not measured yet: the full height.
    expect(fitSlideImage(340, 0, 0)).toBe(340);
  });
});
