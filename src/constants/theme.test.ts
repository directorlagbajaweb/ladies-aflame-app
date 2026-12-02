import { CHIP_GLASS, COLORS, GLASS, WHITE_ALPHA } from '@/constants/theme';
import { contrastRatio } from '@/utils/contrast';

// WCAG 2.2: text 4.5:1 (1.4.3); icons and shapes that show a state 3:1 (1.4.11).
const TEXT = 4.5;
const NON_TEXT = 3;

// What things sit on. Translucent layers are painted over the ones below.
const ON = {
  background: [COLORS.background],
  surface: [COLORS.surface],
  glass: [COLORS.background, GLASS.fill],
  // Home card tags: chips on the card surface.
  chipOnSurface: [COLORS.surface, CHIP_GLASS.fill],
  // Prayer and onboarding orb: two faint white fills over the background.
  orb: [COLORS.background, WHITE_ALPHA.orbFill, WHITE_ALPHA.orbInnerFill],
  white: [COLORS.white],
};

const textPairs: [string, string, string[]][] = [
  ['text on background', COLORS.text, ON.background],
  ['text on surface', COLORS.text, ON.surface],
  ['text on glass', COLORS.text, ON.glass],
  ['muted on background', COLORS.muted, ON.background],
  ['muted on surface', COLORS.muted, ON.surface],
  ['muted on glass (Reminders time value)', COLORS.muted, ON.glass],
  ['gold on background', COLORS.gold, ON.background],
  ['gold on surface', COLORS.gold, ON.surface],
  ['weekday letters on background', COLORS.weekday, ON.background],
  ['dark text on white buttons', COLORS.onWhite, ON.white],
  ['pill and nav text on glass', WHITE_ALPHA.tagText, ON.glass],
  ['Home card tag text on its chip', WHITE_ALPHA.tagText, ON.chipOnSurface],
  ['Prayer declaration on background', WHITE_ALPHA.declaration, ON.background],
];

const shapePairs: [string, string, string[]][] = [
  ['off switch track on the glass card', COLORS.switchTrackOff, ON.glass],
  ['on switch track on the glass card', COLORS.white, ON.glass],
  ['inactive onboarding dot on background', COLORS.dotInactive, ON.background],
  ['current onboarding dot on background', COLORS.white, ON.background],
  ['pink icon on the white Declaration button', COLORS.pink, ON.white],
  ['pink flame on the orb', COLORS.pink, ON.orb],
  ['pink on background', COLORS.pink, ON.background],
];

describe('theme contrast', () => {
  it.each(textPairs)('%s reaches 4.5:1', (_name, fg, bg) => {
    expect(contrastRatio([fg], bg)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(shapePairs)('%s reaches 3:1', (_name, fg, bg) => {
    expect(contrastRatio([fg], bg)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  // The state greys are the darkest neutral greys that still reach 3:1.
  it.each([
    ['switchTrackOff', COLORS.switchTrackOff, ON.glass],
    ['dotInactive', COLORS.dotInactive, ON.background],
  ] as const)('%s is the darkest grey that reaches 3:1', (_name, grey, bg) => {
    const value = parseInt(grey.slice(1, 3), 16);
    expect(grey).toBe(`#${grey.slice(1, 3).repeat(3)}`);
    const darker = `#${(value - 1).toString(16).padStart(2, '0').repeat(3)}`;
    expect(contrastRatio([darker], bg)).toBeLessThan(NON_TEXT);
  });
});
