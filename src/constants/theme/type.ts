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

// The type scale of the redesign. Screens move onto these as they are restyled.
export const TYPE_ROLES = {
  // Onboarding and Light your flame headings.
  display: { ...FACE.heading, ...size(32), letterSpacing: -0.5 },
  // Screen titles.
  h1: { ...FACE.heading, ...size(28) },
  // Section headings, the day's title on today's card.
  h2: { ...FACE.heading, ...size(22) },
  // Card titles.
  h3: { ...FACE.heading, ...size(18, 26) },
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
} as const satisfies Record<string, TextStyle>;

// The current screens' text styles: each one's face is its role (heading,
// label or body) and its size is the screen's own until it is restyled.
export const TYPE = {
  title: { ...FACE.heading, ...size(22) },
  // Status lines (loading, empty list).
  body: { ...FACE.body, ...size(16) },
  brand: { ...FACE.heading, ...size(21) },
  sectionHeading: { ...FACE.heading, ...size(17) },
  dayLabel: { ...FACE.label, ...size(11) },
  badge: { ...FACE.label, ...size(12) },
  // homeVerseStyle scales the size, line height and letter spacing together.
  verse: { ...FACE.label, ...size(23), letterSpacing: 0 },
  reference: { ...FACE.label, ...size(13) },
  subtitle: { ...FACE.label, ...size(13) },
  prayerTitle: { ...FACE.heading, ...size(24) },
  time: { ...FACE.label, ...size(11) },
  prayerText: { ...FACE.body, ...size(16, 25.6) },
  entryDate: { ...FACE.label, ...size(12) },
  entryText: { ...FACE.body, ...size(16, 23.2) },
  caption: { ...FACE.body, ...size(12) },
  button: {
    ...FACE.label,
    ...size(16),
    // Labels that wrap with large text stay centred.
    textAlign: 'center',
  },
  toggle: { ...FACE.label, ...size(13) },
  bookName: { ...FACE.label, ...size(16) },
  chapterNumber: { ...FACE.label, ...size(16) },
  readerVerse: { ...FACE.body, ...size(18, 28.8) },
  // Nested inside the verse's Text, so it takes the verse's line height.
  readerVerseNumber: { ...FACE.label, fontSize: 12 },
  psalmTitle: { ...FACE.body, ...size(14, 21), fontStyle: 'italic' },
  scriptureHeading: { ...FACE.heading, ...size(13) },
  tagline: { ...FACE.label, ...size(13) },
  streakNumber: { ...FACE.heading, ...size(28) },
  profileRow: { ...FACE.label, ...size(15) },
  aboutBody: { ...FACE.body, ...size(15, 22) },
  onboardingHeadline: { ...FACE.heading, ...size(28), letterSpacing: -0.5 },
  onboardingBody: { ...FACE.body, ...size(16, 24) },
  // A single-line field: a line height there moves the text off-centre on
  // iOS, and the field's own minimum height gives it room.
  searchInput: { ...FACE.label, fontSize: 16 },
  chip: { ...FACE.label, ...size(14) },
  resultReference: { ...FACE.heading, ...size(13) },
  resultVerse: { ...FACE.body, ...size(16, 24) },
  pickerOption: { ...FACE.label, ...size(17) },
  pickerOptionSelected: { ...FACE.heading, ...size(17) },
  tag: { ...FACE.label, ...size(10) },
  // Read screen: reflection paragraphs and self-reflection questions.
  readBody: { ...FACE.body, ...size(16, 25.6) },
  // Home card: today's date and the devotional title above the verse.
  cardDate: { ...FACE.label, ...size(12) },
  cardTitle: { ...FACE.heading, ...size(16) },
} as const satisfies Record<string, TextStyle>;

// Styles with no line height of their own, and why (theme.test.ts allows only these).
export const NO_LINE_HEIGHT: readonly (keyof typeof TYPE)[] = ['readerVerseNumber', 'searchInput'];
