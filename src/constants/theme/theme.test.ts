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
  COLORS,
  FIELD,
  FONT_FAMILY,
  HOME,
  MIN_LINE_HEIGHT_RATIO,
  NO_LINE_HEIGHT,
  TYPE_ROLES,
} from '@/constants/theme';
import { composite, contrastRatio } from '@/utils/contrast';

// WCAG 2.2: text 4.5:1 (1.4.3); icons and shapes that show a state 3:1 (1.4.11).
const TEXT = 4.5;
const NON_TEXT = 3;

// What things sit on. Translucent layers are painted over the ones below.
const ON = {
  background: [COLORS.background],
  // Cards, rows, sheets and the quiet pill button.
  surface: [COLORS.surface],
  // Pressed cards and rows, the editor, the picker's chosen option.
  raised: [COLORS.raised],
  // The search pill and search field, and pressed.
  field: [COLORS.background, FIELD.fill],
  fieldPressed: [COLORS.background, FIELD.fillPressed],
  tabBar: [COLORS.tabBar],
  // The darkest part of the glow, behind header text.
  glowTop: [COLORS.glowTop],
  // The lightest part of a glow without its warm spot (the title bands).
  glowDeep: [COLORS.glowDeep],
  accent: [COLORS.accent],
  accentPressed: [COLORS.accentPressed],
  white: [COLORS.white],
  whitePressed: [COLORS.whitePressed],
};

const textPairs: [string, string, string[]][] = [
  ['text on background', COLORS.text, ON.background],
  ['text on surface (cards, rows, quiet buttons)', COLORS.text, ON.surface],
  ['text on raised (pressed, the editor)', COLORS.text, ON.raised],
  ['text in the search field', COLORS.text, ON.field],
  ['text on the glow behind the header', COLORS.text, ON.glowTop],
  ['text anywhere on a glow without its warm spot', COLORS.text, ON.glowDeep],
  ['text on the tab bar', COLORS.text, ON.tabBar],
  ['soft reading text on background', COLORS.textSoft, ON.background],
  ['soft reading text on surface (highlighted passage, search results)', COLORS.textSoft, ON.surface],
  ['soft reading text on raised (pressed search result)', COLORS.textSoft, ON.raised],
  ['muted on background', COLORS.muted, ON.background],
  ['muted on surface', COLORS.muted, ON.surface],
  ['muted on raised (editor placeholder, picker options)', COLORS.muted, ON.raised],
  ['muted on the glow behind the header', COLORS.muted, ON.glowTop],
  ['muted tab labels on the tab bar', COLORS.muted, ON.tabBar],
  ['search pill label', COLORS.muted, ON.field],
  ['search pill label, pressed', COLORS.muted, ON.fieldPressed],
  ['blush labels on background', COLORS.blush, ON.background],
  ['blush captions on surface (dates, references, dev rows)', COLORS.blush, ON.surface],
  ['blush captions on raised (pressed cards)', COLORS.blush, ON.raised],
  ['accent links ("See all") on background', COLORS.accent, ON.background],
  ['accent links on surface', COLORS.accent, ON.surface],
  ['accent links on raised', COLORS.accent, ON.raised],
  ['pressed accent link on background', COLORS.accentPressed, ON.background],
  ['pressed accent link on surface', COLORS.accentPressed, ON.surface],
  ['dark label on accent buttons', COLORS.onAccent, ON.accent],
  ['dark label on pressed accent buttons', COLORS.onAccent, ON.accentPressed],
  ['ink on the white card', COLORS.ink, ON.white],
  ['muted ink on the white card', COLORS.inkMuted, ON.white],
  ['accent label on the white card', COLORS.accentOnLight, ON.white],
  ['ink on the white card, pressed', COLORS.ink, ON.whitePressed],
  ['muted ink on the white card, pressed', COLORS.inkMuted, ON.whitePressed],
  ['Read more / Show less on the white card, pressed', COLORS.accentOnLight, ON.whitePressed],
  ['field error message on background', COLORS.error, ON.background],
  ['error text on surface (banners)', COLORS.error, ON.surface],
  ['error text on raised', COLORS.error, ON.raised],
  ['text in an account field', COLORS.text, ON.field],
  ['field placeholder and hint in an account field', COLORS.muted, ON.field],
  ['field error message and banner text on the account card', COLORS.errorOnLight, ON.white],
  ['field labels, typed text and banner text on the account card', COLORS.ink, ON.white],
  ['hints, placeholders and subtitles on the account card', COLORS.inkMuted, ON.white],
  ['links on the account card', COLORS.accentOnLight, ON.white],
  ['pressed links on the account card', COLORS.accentOnLight, ON.whitePressed],
  ['link prefix on the account card, pressed', COLORS.ink, ON.whitePressed],
  ['white label on the red Delete account button', COLORS.white, [COLORS.errorOnLight]],
  ['white label on the red button, pressed', COLORS.white, [COLORS.dangerPressed]],
  ['Delete account row (error) on the Profile card', COLORS.error, ON.surface],
  ['Delete account row (error) on the Profile card, pressed', COLORS.error, ON.raised],
  ['email (muted) on the Profile card', COLORS.muted, ON.surface],
  ['Sign in link on the sync prompt', COLORS.accentOnLight, [COLORS.blushTile]],
  ['saved list line (muted) on a row, pressed', COLORS.muted, ON.raised],
];

const shapePairs: [string, string, string[]][] = [
  ['off switch track on the Reminders card', COLORS.switchTrackOff, ON.surface],
  ['on switch track (accent) on the Reminders card', COLORS.accent, ON.surface],
  ['inactive page dot on background', COLORS.dotInactive, ON.background],
  ['current page dot (accent) on background', COLORS.accent, ON.background],
  ['active tab (accent) on the tab bar', COLORS.accent, ON.tabBar],
  ['inactive tab icon (muted) on the tab bar', COLORS.muted, ON.tabBar],
  ['dark icon on accent buttons (play)', COLORS.onAccent, ON.accent],
  ['white arrow or + on the round accent button', COLORS.white, ON.accent],
  ['white arrow or + on the round button, pressed', COLORS.white, ON.accentPressed],
  ['accent shapes on the surface (streak flame)', COLORS.accent, ON.surface],
  ['accent on background', COLORS.accent, ON.background],
  ['blush icons on surface (row icons)', COLORS.blush, ON.surface],
  ['verse bookmark (blush), not saved, on background', COLORS.blush, ON.background],
  ['verse bookmark (accent), saved, pressed', COLORS.accent, ON.raised],
  ['muted icons on surface (chevrons, trash)', COLORS.muted, ON.surface],
  ['done day (accent) in the week strip, on background', COLORS.accent, ON.background],
  ['accent quote mark on the white card', COLORS.accentOnLight, ON.white],
  ['accent quote mark on the white card, pressed', COLORS.accentOnLight, ON.whitePressed],
  ['invalid field edge and error icon on background', COLORS.error, ON.background],
  ['invalid field edge on the field', COLORS.error, ON.field],
  ['focused field edge (accent) on background', COLORS.accent, ON.background],
  ['focused field edge (accent) on the field', COLORS.accent, ON.field],
  ['valid check on the field', COLORS.success, ON.field],
  ['error banner edge and icon on surface', COLORS.error, ON.surface],
  ['success banner edge and icon on surface', COLORS.success, ON.surface],
  ['code box edge (muted) on the field', COLORS.muted, ON.field],
  ['field and code box edge on the account card', COLORS.fieldEdgeOnLight, ON.white],
  ['focused field edge (accent) on the account card', COLORS.accent, ON.white],
  ['invalid field edge and error icon on the account card', COLORS.errorOnLight, ON.white],
  ['valid check and success banner edge on the account card', COLORS.successOnLight, ON.white],
  ['info banner edge and icon on the account card', COLORS.accentOnLight, ON.white],
  ['offline icon and eye icon on the account card', COLORS.inkMuted, ON.white],
  ['red Delete account button on the white sheet', COLORS.errorOnLight, ON.white],
  ['red button, pressed, on the white sheet', COLORS.dangerPressed, ON.white],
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
    ['switchTrackOff', COLORS.switchTrackOff, ON.surface],
    ['dotInactive', COLORS.dotInactive, ON.background],
  ] as const)('%s is the darkest grey that reaches 3:1', (_name, grey, bg) => {
    const value = parseInt(grey.slice(1, 3), 16);
    expect(grey).toBe(`#${grey.slice(1, 3).repeat(3)}`);
    const darker = `#${(value - 1).toString(16).padStart(2, '0').repeat(3)}`;
    expect(contrastRatio([darker], bg)).toBeLessThan(NON_TEXT);
  });

  // On white it is the other way round: the lightest grey that still reaches 3:1.
  it('fieldEdgeOnLight is the lightest grey that reaches 3:1 on white', () => {
    const grey = COLORS.fieldEdgeOnLight;
    const value = parseInt(grey.slice(1, 3), 16);
    expect(grey).toBe(`#${grey.slice(1, 3).repeat(3)}`);
    const lighter = `#${(value + 1).toString(16).padStart(2, '0').repeat(3)}`;
    expect(contrastRatio([lighter], ON.white)).toBeLessThan(NON_TEXT);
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
  const styles: [string, TextStyle][] = Object.entries(TYPE_ROLES).map(
    ([name, style]): [string, TextStyle] => [`TYPE_ROLES.${name}`, style]
  );
  const unsized = new Set(NO_LINE_HEIGHT.map((name) => `TYPE_ROLES.${name}`));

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

  it.each(NO_LINE_HEIGHT)('TYPE_ROLES.%s has no line height of its own (allowed)', (name) => {
    expect(TYPE_ROLES[name]).not.toHaveProperty('lineHeight');
  });
});
