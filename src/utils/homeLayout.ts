import { HOME } from '@/constants/theme';

/**
 * Height of the dark gradient at the bottom of the Home card: the design's
 * 430px, or more when large text makes the lower content (verse, reference,
 * tags and buttons, measured up from the card's bottom edge) taller, so the
 * gradient always reaches 56px above the top of the verse.
 */
export function homeGradientHeight(contentHeight: number): number {
  return Math.max(HOME.gradientHeight, Math.ceil(contentHeight) + HOME.gradientAboveContent);
}
