import type { TextStyle } from 'react-native';

// Design values for Ladies Aflame. Source of truth: the Figma Make prototype.

export const COLORS = {
  background: '#09090A',
  surface: '#161617',
  border: '#3A3A3F',
  text: '#F4F4F6',
  muted: '#8E8E98',
  // The logo's hot pink (sampled from assets/brand/logo-source.png).
  pink: '#FE349A',
  gold: '#C9A84C',
  // Solid white controls (active tab, play button) with dark content on them.
  white: '#FFFFFF',
  onWhite: '#19191B',
  // Home devotional card, behind its photo.
  homeCard: '#151313',
  // Day letters under the Home week row.
  weekday: '#9B9BA3',
  // Non-text shapes that show a state need 3:1 against what is behind them.
  // Each is the darkest neutral grey that reaches it (see theme.test.ts).
  // Off switch track, on the glass card (GLASS.fill over the background).
  switchTrackOff: '#707070',
  // Onboarding dots for the slides you are not on, on the background.
  dotInactive: '#5D5D5D',
};

// The main white pill buttons (onboarding, Save, Done, Try again, the reading
// screen's buttons, Go to Home) share one height; their text is TYPE.button.
export const BUTTON = {
  // Minimum height; the button grows with large text.
  height: 52,
  paddingY: 12,
};

// Large text (the system text size setting). Heights that hold text are
// minimum heights, so text can grow; these adapt layouts that would not fit.
export const LARGE_TEXT = {
  // From this text scale, buttons that sit side by side stack instead, and
  // the chapter grid uses fewer columns.
  stackButtonsAt: 1.5,
  // The app name beside the logo grows no more than this (maxFontSizeMultiplier).
  brandMaxScale: 1.3,
};

// Screens outside the tabs: the back button, then the title this far below it.
// From the top safe area to the title: BACK_BUTTON.size + titleGap = 50.
export const STACK_SCREEN = {
  titleGap: 6,
  bottomGap: 24,
};

// Translucent white used over the dark Home card and header.
export const WHITE_ALPHA = {
  todayHalo: 'rgba(255,255,255,0.06)',
  cardBorder: 'rgba(255,255,255,0.08)',
  tagText: 'rgba(255,255,255,0.88)',
  // Edge of Home's white Read button.
  readButtonBorder: 'rgba(255,255,255,0.7)',
  // Prayer orb
  orbFill: 'rgba(255,255,255,0.08)',
  orbRing: 'rgba(255,255,255,0.08)',
  orbInnerFill: 'rgba(255,255,255,0.04)',
  // Soft white for long text (the prayer, Read's paragraphs) and some icons.
  prayerText: 'rgba(255,255,255,0.85)',
  // Barely-there edge on dark cards (Journal cards, Home header buttons).
  faintBorder: 'rgba(255,255,255,0.025)',
  // Profile streak card fill.
  streakFill: 'rgba(255,255,255,0.1)',
};

// Frosted glass used for buttons, chips and badges over content.
export const GLASS = {
  fill: 'rgba(255,255,255,0.12)',
  border: 'rgba(255,255,255,0.18)',
};

// Lighter, smaller glass for the tag chips on the Home card.
export const CHIP_GLASS = {
  fill: 'rgba(255,255,255,0.14)',
  border: 'rgba(255,255,255,0.12)',
};

// Darker glass for the floating bottom navigation bar.
export const NAV_GLASS = {
  fill: 'rgba(28,28,32,0.42)',
  border: 'rgba(255,255,255,0.16)',
  inactiveIcon: 'rgba(255,255,255,0.85)',
};

// Controls that can't be used yet (no audio, no secure storage) are dimmed.
export const DISABLED_OPACITY = 0.4;

export const RADIUS = {
  card: 20,
  homeCard: 30,
  pill: 999,
};

export const SPACING = {
  screenX: 22,
};

export const SHADOW = {
  glassButton: {
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 7 },
    elevation: 6,
  },
  whiteButton: {
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  floatingButton: {
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};

// Prayer screen measurements, from the design.
export const PRAYER = {
  screenPaddingTop: 14,
  // Space left between the end of the content and the top of the tab bar.
  bottomGap: 24,
  subtitleGap: 4,
  orbSize: 200,
  orbMarginTop: 28,
  orbPadding: 13,
  orbRingInset: 25,
  flameSize: 70,
  // Top highlight and drop shadow around the orb.
  orbShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 20px 52px rgba(0,0,0,0.26)',
  titleMarginTop: 20,
  playerMarginTop: 19,
  playerGap: 16,
  playButton: 62,
  playIconSize: 25,
  trackHeight: 3,
  timesMarginTop: 8,
  prayerMarginTop: 22,
  // Between the prayer's paragraphs.
  paragraphGap: 16,
};

// Journal list measurements, from the design.
export const JOURNAL = {
  screenPaddingTop: 14,
  // Space left between the last item and the top of the tab bar.
  bottomGap: 24,
  subtitleGap: 4,
  noticeMarginTop: 16,
  listMarginTop: 22,
  cardGap: 12,
  cardMinHeight: 118,
  cardPadding: 16,
  cardInnerGap: 10,
  previewMarginTop: 8,
  previewLines: 2,
  trashButton: 28,
  trashIconSize: 19,
  footerMarginTop: 20,
  footerGap: 6,
  lockIconSize: 14,
  newButton: 54,
  newButtonRight: 25,
  // Gap between the new-entry button and the top of the tab bar.
  newButtonAboveBar: 12,
  plusIconSize: 25,
};

// Profile tab, from the design.
export const PROFILE = {
  screenPaddingTop: 14,
  // Space left between the footer and the top of the tab bar.
  bottomGap: 24,
  // Minimum heights: they grow with large text.
  headerHeight: 34,
  identityMarginTop: 9,
  avatarSize: 96,
  avatarIconSize: 42,
  nameMarginTop: 13,
  taglineAfterName: 2,
  taglineAfterAvatar: 13,
  streakMarginTop: 18,
  streakHeight: 72,
  streakGap: 8,
  streakFlameSize: 25,
  // Top highlight inside the glass streak card.
  streakHighlight: 'inset 0 1px 0 rgba(255,255,255,0.08)',
  streakHintGap: 6,
  listMarginTop: 16,
  rowHeight: 49,
  rowPaddingX: 16,
  rowPaddingY: 12,
  chevronSize: 16,
  footerMarginTop: 17,
};

// About screen. Not in the design; built from the same parts.
export const ABOUT = {
  appMarginTop: 24,
  lineGap: 4,
  sectionMarginTop: 28,
  sectionGap: 10,
  lockIconSize: 14,
  footerGap: 6,
};

// Reminders screen and its time picker sheet. Not in the design; built from
// the same parts as Profile and About.
export const REMINDERS = {
  cardMarginTop: 20,
  rowMinHeight: 56,
  rowPaddingX: 16,
  rowPaddingY: 12,
  rowGap: 12,
  valueGap: 6,
  chevronSize: 16,
  noteMarginTop: 12,
  noteGap: 6,
  // "Notifications are turned off" note and its Open Settings button.
  helpMarginTop: 16,
  settingsButtonMarginTop: 12,
  // Off switch: grey track (COLORS.switchTrackOff) with a light thumb.
  // On switch: white track with a dark thumb (COLORS.onWhite).
  // Picker sheet
  backdrop: 'rgba(0,0,0,0.6)',
  sheetPaddingTop: 20,
  sheetBottomGap: 24,
  columnsMarginTop: 16,
  columnGap: 8,
  visibleOptions: 5,
  // Minimum height of one option; it grows with large text.
  optionHeight: 44,
  optionPaddingY: 8,
  buttonsMarginTop: 20,
  buttonGap: 12,
};

// Back arrow used on screens outside the tabs.
export const BACK_BUTTON = {
  size: 44,
  iconSize: 22,
};

// Bible tab, from the design.
export const BIBLE = {
  screenPaddingTop: 14,
  // Space left between the last row and the top of the tab bar.
  bottomGap: 24,
  subtitleGap: 4,
  searchButton: 42,
  searchIconSize: 19,
  toggleMarginTop: 22,
  toggleGap: 8,
  // At least 44px: the minimum tap area. Minimum heights grow with large text.
  toggleHeight: 44,
  togglePaddingX: 16,
  togglePaddingY: 8,
  listMarginTop: 20,
  rowHeight: 58,
  rowPaddingX: 16,
  rowPaddingY: 12,
  metaGap: 8,
  chevronSize: 16,
  divider: 1,
};

// Chapter grid. Not in the design; built from the same parts.
export const CHAPTER_GRID = {
  columns: 5,
  gap: 10,
  radius: 14,
  marginTop: 20,
  // Tap area never smaller than this, even on narrow phones.
  minCell: 48,
  // Fewer columns at large text, so the numbers fit their cells: three, or
  // two for books with 100 chapters or more (Psalms).
  largeTextColumns: 3,
  largeTextColumnsThreeDigits: 2,
};

// Reading screen. Not in the design; built from the same parts.
export const READER = {
  contentMarginTop: 16,
  verseGap: 10,
  titleGap: 12,
  headingMarginTop: 14,
  headingGap: 6,
  navMarginTop: 32,
  navGap: 12,
  navIconSize: 16,
  // A verse opened from search: scrolled near the top, softly highlighted.
  verseScrollOffset: 12,
  highlightPadX: 10,
  highlightPadY: 6,
  highlightRadius: 12,
  highlightFill: 'rgba(255,255,255,0.08)',
};

// Read screen (/today): the day's devotional in full. Not in the design;
// built from the same parts as Home and the reader.
export const READ = {
  // Verse card, the Home card's surface.
  cardMarginTop: 16,
  cardPadding: 17,
  labelGap: 6,
  referenceGap: 10,
  referenceIconGap: 7,
  referenceIconSize: 16,
  themeMarginTop: 14,
  // Between sections, and from a section heading to its content.
  sectionMarginTop: 28,
  headingGap: 10,
  // Between paragraphs, and between questions.
  paragraphGap: 14,
  // Reading rows (minimum height: they grow with large text).
  rowHeight: 52,
  rowPaddingX: 16,
  rowPaddingY: 12,
  rowGap: 12,
  rowIconSize: 18,
  chevronSize: 16,
  divider: 1,
  journalMarginTop: 32,
};

// The ministry's butterfly-and-leaf mark beside the app name (Home and onboarding).
export const BRAND = {
  logoHeight: 32,
  // Larger mark on the not-found and error screens.
  messageLogoHeight: 64,
};

// Not-found and error screens.
export const MESSAGE = {
  titleMarginTop: 24,
  bodyMarginTop: 8,
  buttonsMarginTop: 32,
  buttonGap: 12,
  buttonPaddingX: 28,
};

// Onboarding: three slides, same layout on each.
export const ONBOARDING = {
  screenPaddingTop: 14,
  bottomGap: 24,
  brandGap: 10,
  // Below this screen height the orb shrinks so everything fits.
  smallScreenHeight: 700,
  orbSize: 200,
  orbSizeSmall: 160,
  // Icon size as a share of the orb (70px in a 200px orb, as on Prayer).
  orbIconRatio: 0.35,
  contentPaddingY: 24,
  headlineMarginTop: 32,
  bodyMarginTop: 12,
  dotSize: 8,
  dotGap: 8,
  buttonMarginTop: 24,
  fadeMs: 220,
};

// Bible search. Not in the design; built from the same parts.
export const SEARCH = {
  headerGap: 8,
  fieldHeight: 48,
  // The 44px clear button plus this padding is the 48px minimum.
  fieldPaddingY: 2,
  fieldPaddingLeft: 16,
  fieldIconSize: 18,
  fieldIconGap: 10,
  clearSize: 44,
  clearIconSize: 16,
  contentMarginTop: 18,
  hintGap: 14,
  chipGap: 8,
  chipHeight: 36,
  chipPaddingX: 14,
  chipPaddingY: 6,
  goMarginBottom: 16,
  goGap: 6,
  rowMinHeight: 56,
  rowPaddingY: 12,
  rowGap: 4,
  countMarginBottom: 4,
  limitMarginTop: 16,
  // Typing must pause this long before a word search runs. The minimum query
  // length and the result limit live in src/content/bible/search.ts.
  debounceMs: 300,
};

// Write/edit screen. Not in the design; built from the same parts.
export const JOURNAL_ENTRY = {
  editorMarginTop: 20,
  editorPadding: 16,
  footerMarginTop: 14,
  saveMarginTop: 14,
};

// Home screen measurements, from the design.
export const HOME = {
  // Header (minimum height; it grows with large text)
  topBarHeight: 62,
  topBarPaddingTop: 9,
  topBarPaddingBottom: 7,
  brandGap: 10,
  headerButtonSize: 42,
  headerButtonGap: 8,
  headerIconSize: 19,
  dotSize: 6,
  dotInset: 8,
  dotBorder: 1.5,
  // This week
  weekPaddingTop: 13,
  weekHeadingHeight: 26,
  weekRowMarginTop: 10,
  dayGap: 7,
  daySize: 40,
  dayLabelGap: 4,
  dayRing: 1.5,
  todayRing: 2,
  checkSize: 17,
  // Devotional card
  cardInset: 12,
  // Photo band at the top of the card: this share of the window height,
  // within these limits. It keeps its height with large text. No text on the
  // photo apart from the Day badge.
  photoBandShare: 0.3,
  photoBandMin: 200,
  photoBandMax: 320,
  // Crop: the point of the photo kept in view (the closed eyes, nose and
  // praying hands, about 56% down the picture). With contentFit "cover" the
  // band is always the photo's full width, so only the vertical position
  // matters: 62% aligns that point with the middle of the band.
  photoPosition: { top: '62%', left: '50%' } as const,
  badgeInset: 15,
  badgePaddingX: 11,
  badgePaddingY: 7,
  contentInset: 17,
  // Space between the photo band and the date line.
  bodyPaddingTop: 16,
  // Date line, title and verse (on the card surface, below the photo).
  dateTitleGap: 4,
  titleVerseGap: 10,
  // Verse size by length (see homeVerseStyle): up to verseShortMax characters
  // at TYPE.verse; up to verseMediumMax at verseMediumScale; longer at
  // verseLongScale. Never below verseMinFontSize.
  verseShortMax: 140,
  verseMediumMax: 260,
  verseMediumScale: 0.8,
  verseLongScale: 0.65,
  verseMinFontSize: 20,
  rowGap: 10,
  referenceIconGap: 7,
  referenceIconSize: 16,
  tagGap: 5,
  tagHeight: 25,
  tagPaddingX: 9,
  tagPaddingY: 4,
  tagIconGap: 4,
  tagIconPaddingLeft: 7,
  tagIconPaddingRight: 8,
  tagIconSize: 12,
  // Gap between the verse block and the tallest action button.
  contentAboveActions: 20,
  // Gap between the action buttons and the top of the floating tab bar.
  actionsAboveBar: 33,
  actionGap: 17,
  journalButton: 54,
  journalIconSize: 23,
  listenButton: 46,
  listenIconSize: 21,
  // Read: the white button on the right.
  readButton: 62,
  readIconSize: 29,
  readIconStroke: 1.65,
};

// Every Inter weight is registered under this one family in the root layout,
// so pick a weight with `fontWeight`. If the fonts fail to load, React Native
// falls back to the system font and still honours the weight.
export const FONT_FAMILY = 'Inter';

export const TYPE = {
  title: {
    fontFamily: FONT_FAMILY,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.65,
  },
  body: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
  },
  brand: {
    fontFamily: FONT_FAMILY,
    fontSize: 21,
    lineHeight: 21,
    fontWeight: '800',
    letterSpacing: -0.75,
  },
  sectionHeading: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.35,
  },
  dayLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
  badge: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  verse: {
    fontFamily: FONT_FAMILY,
    fontSize: 23,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  reference: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '600',
  },
  subtitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500',
  },
  prayerTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  time: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
  },
  prayerText: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 25.6,
    fontWeight: '400',
  },
  entryDate: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  entryText: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 23.2,
    fontWeight: '500',
  },
  caption: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  button: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    // Labels that wrap with large text stay centred.
    textAlign: 'center',
  },
  toggle: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '600',
  },
  bookName: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '500',
  },
  chapterNumber: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  readerVerse: {
    fontFamily: FONT_FAMILY,
    fontSize: 18,
    lineHeight: 28.8,
    fontWeight: '400',
  },
  readerVerseNumber: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '600',
  },
  psalmTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '400',
    fontStyle: 'italic',
  },
  scriptureHeading: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  tagline: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  streakNumber: {
    fontFamily: FONT_FAMILY,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
  },
  profileRow: {
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  aboutBody: {
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  onboardingHeadline: {
    fontFamily: FONT_FAMILY,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.65,
  },
  onboardingBody: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  searchInput: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: '500',
  },
  chip: {
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
  },
  resultReference: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
  },
  resultVerse: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  pickerOption: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '500',
  },
  pickerOptionSelected: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  tag: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
  },
  // Read screen: reflection paragraphs and self-reflection questions.
  readBody: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 25.6,
    fontWeight: '400',
  },
  // Home card: today's date and the devotional title above the verse.
  cardDate: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  cardTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
} satisfies Record<string, TextStyle>;
