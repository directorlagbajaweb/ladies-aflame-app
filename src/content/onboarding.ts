import type { ImageSlotName } from '@/content/imageSlots';
import { pageDotsLabel } from '@/utils/labels';

/*
 * Onboarding: three slides, then Light your flame. The pure step logic for
 * src/app/onboarding.tsx; the flame's own logic is in src/content/flame.ts.
 */

/** imageTop: image with a curved bottom edge, then the text. imageBottom: text, then image with a curved top edge. */
export type SlideLayout = 'imageTop' | 'imageBottom';

export type SlideStep = {
  kind: 'slide';
  id: 'slide1' | 'slide2' | 'slide3';
  layout: SlideLayout;
  image: ImageSlotName;
  heading: string;
  body: string;
};

export type FlameStep = {
  kind: 'flame';
  id: 'flame';
  heading: string;
  body: string;
};

export type OnboardingStep = SlideStep | FlameStep;

export const SLIDES: readonly SlideStep[] = [
  {
    kind: 'slide',
    id: 'slide1',
    layout: 'imageTop',
    image: 'onboarding-1',
    heading: 'Where every day begins with His Word.',
    body: 'One verse, one reflection and one prayer each day, for every day of 2027.',
  },
  {
    kind: 'slide',
    id: 'slide2',
    layout: 'imageBottom',
    image: 'onboarding-2',
    heading: 'Your words. Your prayers. Just you and God.',
    body: 'A private journal that stays on your phone. Write freely. Only you can read it.',
  },
  {
    kind: 'slide',
    id: 'slide3',
    layout: 'imageTop',
    image: 'onboarding-3',
    heading: 'The whole Bible, always with you.',
    body: 'The complete King James Bible, searchable and available offline.',
  },
];

export const FLAME_STEP: FlameStep = {
  kind: 'flame',
  id: 'flame',
  heading: 'Light your flame',
  body: 'A heart on fire for Him, every day.',
};

export const STEPS: readonly OnboardingStep[] = [...SLIDES, FLAME_STEP];

export const LAST_STEP = STEPS.length - 1;

/** The round arrow's label on every slide (on the third it opens Light your flame). */
export const NEXT_LABEL = 'Next';

/** The next step, stopping at the last. */
export const nextStep = (index: number) => Math.min(index + 1, LAST_STEP);

/** The previous step, stopping at the first (Android back). */
export const previousStep = (index: number) => Math.max(index - 1, 0);

/** What screen readers hear for a slide's page dots: "Page 1 of 3". Null on the flame step. */
export const pageLabel = (index: number) =>
  STEPS[index]?.kind === 'slide' ? pageDotsLabel(index, SLIDES.length) : null;

/** Announced to screen readers when the step changes. */
export function stepAnnouncement(index: number): string {
  const step = STEPS[index];
  const page = pageLabel(index);
  return page ? `${step.heading} ${page}` : step.heading;
}

/**
 * The slide image's height. A share of the window at normal text sizes,
 * shrinking as text grows (from 1x to 2x) so the words stay near the top.
 */
export const SLIDE_IMAGE = {
  share: 0.52,
  shareLargeText: 0.3,
  min: 180,
};

export function slideImageHeight(windowHeight: number, fontScale: number): number {
  const t = Math.max(0, Math.min(1, fontScale - 1));
  const share = SLIDE_IMAGE.share + (SLIDE_IMAGE.shareLargeText - SLIDE_IMAGE.share) * t;
  return Math.round(Math.max(SLIDE_IMAGE.min, windowHeight * share));
}

/**
 * The image's height once the text is measured: as tall as slideImageHeight
 * allows, but shorter where that would make the slide scroll, and never
 * below the minimum (then the slide scrolls).
 */
export function fitSlideImage(maxHeight: number, areaHeight: number, textHeight: number): number {
  if (areaHeight <= 0 || textHeight <= 0) return maxHeight;
  const room = Math.floor(areaHeight - textHeight);
  return Math.max(Math.min(SLIDE_IMAGE.min, maxHeight), Math.min(maxHeight, room));
}
