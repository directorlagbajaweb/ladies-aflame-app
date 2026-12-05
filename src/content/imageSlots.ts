/*
 * Image slots for the redesign. The images will be supplied for
 * assets/images/redesign/. Until a file arrives its `source` is null and
 * ImageSlot shows a gradient placeholder.
 *
 * When a file arrives: put it at assets/images/redesign/<file>, then set
 * source to require('../../assets/images/redesign/<file>'). imageSlots.test.ts
 * fails if a file is there but not wired up, or wired up but missing.
 */

export type ImageSlotKind = 'photo' | 'illustration';

export type ImageSlotSpec = {
  /** File name in assets/images/redesign/. */
  file: string;
  /** A photo fills its area (cover); an illustration has a transparent background (contain). */
  kind: ImageSlotKind;
  /** Export size in pixels (3x of a 430pt-wide phone). */
  width: number;
  height: number;
  /** What it shows and where, for whoever makes the image. */
  note: string;
  source: number | null;
};

export const IMAGE_SLOT_NAMES = [
  'onboarding-1',
  'onboarding-2',
  'onboarding-3',
  'home-hero',
  'stories-hero',
  'flame-intro',
] as const;

export type ImageSlotName = (typeof IMAGE_SLOT_NAMES)[number];

export const IMAGE_SLOTS: Record<ImageSlotName, ImageSlotSpec> = {
  'onboarding-1': {
    file: 'onboarding-1.jpg',
    kind: 'photo',
    width: 1290,
    height: 1720,
    note: 'Onboarding slide 1, top, curved bottom edge. Subject in the centre 70%.',
    source: null,
  },
  'onboarding-2': {
    file: 'onboarding-2.jpg',
    kind: 'photo',
    width: 1290,
    height: 1720,
    note: 'Onboarding slide 2, bottom, curved top edge. Journaling and prayer.',
    source: null,
  },
  'onboarding-3': {
    file: 'onboarding-3.jpg',
    kind: 'photo',
    width: 1290,
    height: 1720,
    note: 'Onboarding slide 3, top, curved bottom edge. The Bible, reading.',
    source: null,
  },
  'home-hero': {
    file: 'home-hero.png',
    kind: 'illustration',
    width: 1290,
    height: 1000,
    note: 'Home, in the glow behind the verse cards. The bottom third is covered.',
    source: null,
  },
  'stories-hero': {
    file: 'stories-hero.png',
    kind: 'illustration',
    width: 1290,
    height: 1000,
    note: 'Stories screen, in the glow at the top.',
    source: null,
  },
  'flame-intro': {
    file: 'flame-intro.png',
    kind: 'illustration',
    width: 1290,
    height: 1200,
    note: 'Optional. Light your flame, a faint ember above the heading.',
    source: null,
  },
};
