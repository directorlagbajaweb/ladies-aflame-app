// Measurements for each screen. Shared sizes are in layout.ts.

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
  // On switch: accent track with a dark thumb (COLORS.onAccent).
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
  // Read: the accent button on the right.
  readButton: 62,
  readIconSize: 29,
  readIconStroke: 1.65,
};
