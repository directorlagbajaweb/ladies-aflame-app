// Node built-ins, typed locally: the project has no @types/node (see bible.test.ts).
declare const __dirname: string;
const { readdirSync, readFileSync, statSync } = require('fs') as {
  readdirSync(path: string): string[];
  readFileSync(path: string, encoding: 'utf8'): string;
  statSync(path: string): { isDirectory(): boolean };
};
const { join } = require('path') as { join(...parts: string[]): string };

import type { TextStyle } from 'react-native';

import {
  CHIP_GLASS,
  COLORS,
  FIELD,
  FONT_FAMILY,
  GLASS,
  HOME,
  MIN_LINE_HEIGHT_RATIO,
  NAV_GLASS,
  NO_LINE_HEIGHT,
  TYPE,
  TYPE_ROLES,
  WHITE_ALPHA,
} from '@/constants/theme';
import { composite, contrastRatio } from '@/utils/contrast';

// WCAG 2.2: text 4.5:1 (1.4.3); icons and shapes that show a state 3:1 (1.4.11).
const TEXT = 4.5;
const NON_TEXT = 3;

// What things sit on. Translucent layers are painted over the ones below.
const ON = {
  background: [COLORS.background],
  surface: [COLORS.surface],
  raised: [COLORS.raised],
  glass: [COLORS.background, GLASS.fill],
  glassPressed: [COLORS.background, GLASS.fillPressed],
  // The search pill, and pressed.
  field: [COLORS.background, FIELD.fill],
  fieldPressed: [COLORS.background, FIELD.fillPressed],
  // Home card tags: chips on the card surface.
  chipOnSurface: [COLORS.surface, CHIP_GLASS.fill],
  // Prayer and onboarding orb: two faint white fills over the background.
  orb: [COLORS.background, WHITE_ALPHA.orbFill, WHITE_ALPHA.orbInnerFill],
  // The floating tab bar over the screen.
  navGlass: [COLORS.background, NAV_GLASS.fill],
  tabBar: [COLORS.tabBar],
  // The darkest part of the glow, behind header text.
  glowTop: [COLORS.glowTop],
  // The lightest part of a glow without its warm spot (Read's title band, Prayer's hero).
  glowDeep: [COLORS.glowDeep],
  accent: [COLORS.accent],
  accentPressed: [COLORS.accentPressed],
  white: [COLORS.white],
  whitePressed: [COLORS.whitePressed],
};

const textPairs: [string, string, string[]][] = [
  ['text on background', COLORS.text, ON.background],
  ['text on surface', COLORS.text, ON.surface],
  ['text on raised', COLORS.text, ON.raised],
  ['text on glass', COLORS.text, ON.glass],
  ['text on the glow behind the header', COLORS.text, ON.glowTop],
  ['text anywhere on a glow without its warm spot', COLORS.text, ON.glowDeep],
  ['text on the tab bar', COLORS.text, ON.tabBar],
  ['soft reading text on background', COLORS.textSoft, ON.background],
  ['muted on background', COLORS.muted, ON.background],
  ['muted on surface', COLORS.muted, ON.surface],
  ['muted on raised', COLORS.muted, ON.raised],
  ['muted on glass (Reminders time value, search pill)', COLORS.muted, ON.glass],
  ['muted on the glow behind the header', COLORS.muted, ON.glowTop],
  ['muted tab labels on the tab bar', COLORS.muted, ON.tabBar],
  ['blush labels on background', COLORS.blush, ON.background],
  ['blush labels on surface', COLORS.blush, ON.surface],
  ['blush labels on glass (search results)', COLORS.blush, ON.glass],
  ['accent links ("See all") on background', COLORS.accent, ON.background],
  ['accent links on surface', COLORS.accent, ON.surface],
  ['accent links on raised', COLORS.accent, ON.raised],
  ['pressed accent link on background', COLORS.accentPressed, ON.background],
  ['pressed accent link on surface', COLORS.accentPressed, ON.surface],
  ['dark label on pressed accent buttons', COLORS.onAccent, ON.accentPressed],
  ['secondary button label, pressed', COLORS.text, ON.glassPressed],
  ['search pill label', COLORS.muted, ON.field],
  ['search pill label, pressed', COLORS.muted, ON.fieldPressed],
  ['info card caption (blush) on surface, pressed (raised)', COLORS.blush, ON.raised],
  ['dark label on accent buttons', COLORS.onAccent, ON.accent],
  ['ink on the white card', COLORS.ink, ON.white],
  ['muted ink on the white card', COLORS.inkMuted, ON.white],
  ['accent label on the white card', COLORS.accentOnLight, ON.white],
  ['ink on the white card, pressed', COLORS.ink, ON.whitePressed],
  ['muted ink on the white card, pressed', COLORS.inkMuted, ON.whitePressed],
  ['pill text on glass', WHITE_ALPHA.tagText, ON.glass],
  ['Home card tag text on its chip', WHITE_ALPHA.tagText, ON.chipOnSurface],
];

const shapePairs: [string, string, string[]][] = [
  ['off switch track on the glass card', COLORS.switchTrackOff, ON.glass],
  ['on switch track (accent) on the glass card', COLORS.accent, ON.glass],
  ['inactive onboarding dot on background', COLORS.dotInactive, ON.background],
  ['current onboarding dot on background', COLORS.white, ON.background],
  ['active tab (accent) on the tab bar glass', COLORS.accent, ON.navGlass],
  ['active tab (accent) on the docked tab bar', COLORS.accent, ON.tabBar],
  ['inactive tab icon on the tab bar glass', NAV_GLASS.inactiveIcon, ON.navGlass],
  ['dark icon on accent buttons (tab, Read, play)', COLORS.onAccent, ON.accent],
  ['white arrow on the round accent button', COLORS.white, ON.accent],
  ['white arrow on the round button, pressed', COLORS.white, ON.accentPressed],
  ['inactive tab icon (muted) on the docked tab bar', COLORS.muted, ON.tabBar],
  ['accent shapes on the surface', COLORS.accent, ON.surface],
  ['accent quote mark on the white card, pressed', COLORS.accentOnLight, ON.whitePressed],
  ['done day (accent) in the week strip, on background', COLORS.accent, ON.background],
  ['accent on background', COLORS.accent, ON.background],
  ['blush flame on the orb', COLORS.blush, ON.orb],
  ['accent quote mark on the white card', COLORS.accentOnLight, ON.white],
];

describe('theme contrast', () => {
  it.each(textPairs)('%s reaches 4.5:1', (_name, fg, bg) => {
    expect(contrastRatio([fg], bg)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(shapePairs)('%s reaches 3:1', (_name, fg, bg) => {
    expect(contrastRatio([fg], bg)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  // Home's side cards fade to HOME.sideCardOpacity over whatever is behind
  // them: the dark base, the glow's deepest berry, or its warm centre. The
  // whole card fades, so its text and its white are both mixed with that.
  const rgb = ({ r, g, b }: { r: number; g: number; b: number }) =>
    `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  const faded = (color: string, behind: string) => {
    const n = parseInt(color.slice(1), 16);
    const a = HOME.sideCardOpacity;
    return rgb(composite(behind, `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`));
  };
  it.each(
    [COLORS.background, COLORS.glowDeep, COLORS.peach, COLORS.blush, COLORS.rose].flatMap((behind) =>
      [COLORS.ink, COLORS.inkMuted, COLORS.accentOnLight].map((fg) => [fg, behind] as const)
    )
  )("%s on Home's faded side card over %s reaches 4.5:1", (fg, behind) => {
    expect(contrastRatio([faded(fg, behind)], [faded(COLORS.white, behind)])).toBeGreaterThanOrEqual(
      TEXT
    );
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

// Every .ts and .tsx file under src, except tests.
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('glow colours', () => {
  const GLOW = ['blush', 'peach', 'rose'] as const;

  // Why the rule exists: no text colour is readable on them.
  it.each(GLOW)('no text colour reaches 4.5:1 on %s', (name) => {
    for (const fg of [COLORS.text, COLORS.textSoft, COLORS.muted]) {
      expect(contrastRatio([fg], [COLORS[name]])).toBeLessThan(TEXT);
    }
  });

  // The rule: they only ever colour the glow (gradient stops) or text and
  // icons themselves, never the background of anything that holds text.
  it('never fill a background', () => {
    const src = join(__dirname, '..', '..');
    const pattern = /backgroundColor\s*:\s*COLORS\.(blush|peach|rose)\b/;
    const offenders = sourceFiles(src).filter((file) => pattern.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('type', () => {
  const styles: [string, TextStyle][] = [
    ...Object.entries(TYPE).map(([name, style]): [string, TextStyle] => [`TYPE.${name}`, style]),
    ...Object.entries(TYPE_ROLES).map(([name, style]): [string, TextStyle] => [
      `TYPE_ROLES.${name}`,
      style,
    ]),
  ];
  const unsized = new Set(NO_LINE_HEIGHT.map((name) => `TYPE.${name}`));

  // Poppins is loaded in 400, 500 and 600 only (see the root layout); any other
  // weight would fall back to a synthesised or system face.
  it.each(styles)('%s is Poppins in a loaded weight', (_name, style) => {
    expect(style.fontFamily).toBe(FONT_FAMILY);
    expect(['400', '500', '600']).toContain(style.fontWeight);
  });

  it.each(styles.filter(([name]) => !unsized.has(name)))(
    '%s has a line height of at least 1.4 times its size',
    (_name, style) => {
      expect(style.fontSize).toBeGreaterThan(0);
      expect(style.lineHeight).toBeGreaterThanOrEqual(MIN_LINE_HEIGHT_RATIO * style.fontSize!);
    }
  );

  it.each(NO_LINE_HEIGHT)('TYPE.%s has no line height of its own (allowed)', (name) => {
    expect(TYPE[name]).not.toHaveProperty('lineHeight');
  });
});
