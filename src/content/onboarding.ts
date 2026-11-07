import type { IconName } from '@/components/Icon';

/* The three onboarding slides, and the pure logic for moving between them. */

export type Slide = {
  icon: IconName;
  headline: string;
  body: string;
  button: string;
};

export const SLIDES: readonly Slide[] = [
  {
    icon: 'flame',
    headline: 'Where every day begins with His Word.',
    body: '365 days of scripture, declaration and prayer, from the Ladies Aflame ministry.',
    button: 'Next',
  },
  {
    icon: 'journal',
    headline: 'Your words. Your prayers. Just you and God.',
    body: 'Write privately after each devotional. What you write is saved only on your phone.',
    button: 'Next',
  },
  {
    icon: 'book',
    headline: 'The whole Bible, always with you.',
    body: 'Read the King James Version from Genesis to Revelation, even without a connection.',
    button: 'Begin',
  },
];

export const LAST_SLIDE = SLIDES.length - 1;

/** The next slide, stopping at the last. */
export const nextSlide = (index: number) => Math.min(index + 1, LAST_SLIDE);

/** The previous slide, stopping at the first. */
export const previousSlide = (index: number) => Math.max(index - 1, 0);

/** What screen readers hear for the page dots: "Page 1 of 3". */
export const pageLabel = (index: number) => `Page ${index + 1} of ${SLIDES.length}`;
