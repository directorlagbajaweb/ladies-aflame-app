import type { TextStyle } from 'react-native';

// Every Poppins face the app uses is registered under this one family in the
// root layout, so pick a face with `fontWeight`. If the fonts fail to load,
// React Native falls back to the system font and still honours the weight.
export const FONT_FAMILY = 'Poppins';

// Poppins has tall ascenders and descenders, which Android clips when a line
// is tight. Every style's line height is at least this many times its size
// (theme.test.ts checks).
export const MIN_LINE_HEIGHT_RATIO = 1.4;

// The three faces: headings SemiBold, labels Medium, body text Regular.
export const FACE = {
  heading: { fontFamily: FONT_FAMILY, fontWeight: '600' },
  label: { fontFamily: FONT_FAMILY, fontWeight: '500' },
  body: { fontFamily: FONT_FAMILY, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

/** A size, with the smallest line height allowed for it unless a taller one is given. */
const size = (fontSize: number, lineHeight = Math.ceil(fontSize * MIN_LINE_HEIGHT_RATIO)) => ({
  fontSize,
  lineHeight,
});

// The type scale. Every screen's text uses one of these.
export const TYPE_ROLES = {
  // Onboarding and Light your flame headings.
  display: { ...FACE.heading, ...size(32), letterSpacing: -0.5 },
  // Screen titles.
  h1: { ...FACE.heading, ...size(28) },
  // Section headings, the day's title on today's card.
  h2: { ...FACE.heading, ...size(22) },
  // Card titles.
  h3: { ...FACE.heading, ...size(18, 26) },
  // Small card titles: the Bible's book cards, two to a row.
  h4: { ...FACE.heading, ...size(16, 24) },
  // The verse on the white card.
  verse: { ...FACE.label, ...size(18, 28) },
  body: { ...FACE.body, ...size(16, 26) },
  bodySmall: { ...FACE.body, ...size(14, 22) },
  // Buttons, rows, "See all".
  label: { ...FACE.label, ...size(15, 22) },
  // Small uppercase labels: "TODAY'S VERSE", card captions.
  overline: { ...FACE.label, ...size(12, 18), letterSpacing: 1.5, textTransform: 'uppercase' },
  caption: { ...FACE.body, ...size(12, 18) },
  tab: { ...FACE.label, ...size(11, 16) },
  // The Bible reader: verses, their numbers (nested in the verse's Text, so
  // they take its line height), section headings and psalm titles.
  scripture: { ...FACE.body, ...size(18, 29) },
  scriptureNumber: { ...FACE.label, fontSize: 12 },
  scriptureHeading: { ...FACE.heading, ...size(14, 20) },
  psalmTitle: { ...FACE.body, ...size(14, 22), fontStyle: 'italic' },
  // A single-line field: a line height there moves the text off-centre on
  // iOS, and the field's own minimum height gives it room.
  input: { ...FACE.label, fontSize: 16 },
} as const satisfies Record<string, TextStyle>;

// Styles with no line height of their own, and why (theme.test.ts allows only these).
export const NO_LINE_HEIGHT: readonly (keyof typeof TYPE_ROLES)[] = ['scriptureNumber', 'input'];
