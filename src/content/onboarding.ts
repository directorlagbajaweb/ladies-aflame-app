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

/* ---------- The gentle reveal (Step 24c) ---------- */

/**
 * full: each part unfolds in turn (fade, rise, the photo's zoom and drift).
 * reduced (Reduce Motion): everything fades in quickly together, nothing moves.
 * none (screen reader): everything is there at once, so nothing is hidden
 * while it animates (VoiceOver can skip a view at 0 opacity). Not on web: a
 * browser always reports a screen reader (useScreenReader), and browser screen
 * readers read faded text anyway.
 */
export type RevealMode = 'full' | 'reduced' | 'none';

export function revealMode(opts: { reduceMotion: boolean; screenReader: boolean; web: boolean }): RevealMode {
  if (opts.screenReader && !opts.web) return 'none';
  return opts.reduceMotion ? 'reduced' : 'full';
}

/** When a part starts (after the slide appears), how long it takes, how far it rises (pt), and the photo's starting zoom. */
export type RevealTiming = { delayMs: number; durationMs: number; rise: number; zoomFrom: number };

export type SlidePart = 'photo' | 'heading' | 'body' | 'footer';
export type FlamePart = 'ember' | 'heading' | 'body' | 'button';

const part = (delayMs: number, durationMs: number, rise = 0, zoomFrom = 1): RevealTiming => ({
  delayMs,
  durationMs,
  rise,
  zoomFrom,
});

/** A slide unfolds: photo, heading, body, then the dots and arrow. About 1.5 s in all. */
export const SLIDE_REVEAL: Record<SlidePart, RevealTiming> = {
  photo: part(0, 700, 0, 1.06),
  heading: part(300, 600, 12),
  body: part(450, 600, 12),
  footer: part(600, 900),
};

/** Light your flame: the ember fades in (it has its own motion), then the words and the button rise. */
export const FLAME_REVEAL: Record<FlamePart, RevealTiming> = {
  ember: part(0, 700),
  heading: part(300, 600, 12),
  body: part(450, 600, 12),
  button: part(600, 600, 12),
};

/** Reduce Motion: a quick fade, all together. */
export const REDUCED_FADE_MS = 200;
/** Next or Android back: the slide's content fades out this fast before the next one unfolds. */
export const STEP_EXIT_MS = 200;
/** While a slide is shown, its photo breathes from 1 to `scale` and back over `periodMs`. */
export const PHOTO_BREATHING = { scale: 1.02, periodMs: 12_000 };
/** The dots' active pill glides to its new place over this, as the dots fade in. */
export const DOTS_GLIDE_MS = 600;

/** The timing table for a mode: as designed, a quick shared fade, or nothing to wait for. */
export function revealTimings<K extends string>(
  table: Record<K, RevealTiming>,
  mode: RevealMode
): Record<K, RevealTiming> {
  if (mode === 'full') return table;
  const flat = mode === 'reduced' ? part(0, REDUCED_FADE_MS) : part(0, 0);
  const out = {} as Record<K, RevealTiming>;
  for (const k of Object.keys(table) as K[]) out[k] = flat;
  return out;
}

/** When the last part has finished appearing. */
export function revealTotalMs(table: Record<string, RevealTiming>): number {
  return Math.max(0, ...Object.values(table).map((t) => t.delayMs + t.durationMs));
}

/** The photo's slow breathing, only with the full reveal. */
export function photoBreathing(mode: RevealMode) {
  return mode === 'full' ? PHOTO_BREATHING : null;
}

/** How long the content takes to fade out before the next step (none for screen readers: it changes at once). */
export function exitMs(mode: RevealMode): number {
  return mode === 'none' ? 0 : STEP_EXIT_MS;
}
