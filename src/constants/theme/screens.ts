// Measurements for each screen. Shared sizes are in layout.ts.

// Prayer screen measurements, from the design.
export const PRAYER = {
  // The glow at the top holds the back button, "Today's prayer", the title
  // and the date. No warm spot, so white text can sit anywhere on it.
  heroPaddingBottom: 20,
  heroLineGap: 4,
  // The player card. The play button stays disabled until audio exists.
  sectionGap: 24,
  playerPadding: 16,
  playerGap: 16,
  playButton: 64,
  playIconSize: 26,
  trackHeight: 4,
  trackMarginTop: 10,
  timesMarginTop: 6,
  // Between the prayer's paragraphs.
  paragraphGap: 16,
};

// Journal list: entry cards, state cards and the round + button.
export const JOURNAL = {
  screenPaddingTop: 14,
  // Space left between the last item and the round + button.
  bottomGap: 24,
  subtitleGap: 4,
  noticeMarginTop: 16,
  listMarginTop: 20,
  cardGap: 12,
  cardMinHeight: 96,
  cardPadding: 16,
  cardInnerGap: 8,
  previewMarginTop: 8,
  previewLines: 2,
  // The 44pt delete button reaches this far into the card's padding.
  trashInset: 10,
  trashIconSize: 19,
  footerMarginTop: 20,
  footerGap: 6,
  lockIconSize: 14,
  // Gap between the round + button and the top of the tab bar.
  newButtonAboveBar: 16,
};

// Profile tab: the avatar, the streak card and the rows.
export const PROFILE = {
  screenPaddingTop: 14,
  // Space left between the footer and the top of the tab bar.
  bottomGap: 24,
  identityMarginTop: 16,
  identityGap: 8,
  // Grows with large text, up to LARGE_TEXT.tabLabelMaxScale (Avatar).
  avatarSize: 88,
  streakMarginTop: 20,
  // Minimum heights: they grow with large text.
  streakHeight: 80,
  cardPadding: 16,
  streakGap: 8,
  streakFlameSize: 26,
  streakHintGap: 4,
  listMarginTop: 16,
  rowHeight: 56,
  rowPaddingX: 16,
  rowPaddingY: 12,
  rowGap: 12,
  rowIconSize: 18,
  chevronSize: 16,
  footerMarginTop: 20,
  // Signed in: the Account card (initial, name, email) with Log out, and the
  // quiet Delete account row under the list.
  accountMarginTop: 16,
  accountAvatar: 56,
  accountGap: 14,
  deleteMarginTop: 12,
  // Maybe later: the Create your account card (white).
  guestCardMarginTop: 20,
  guestCardPadding: 20,
  guestCardGap: 8,
};

// About screen: the app card and privacy lines.
export const ABOUT = {
  cardPadding: 16,
  cardGap: 12,
  logoHeight: 40,
  lineGap: 4,
  sectionMarginTop: 24,
  lockIconSize: 14,
  footerGap: 6,
};

// Reminders screen and its time picker sheet, in the card style.
export const REMINDERS = {
  rowMinHeight: 56,
  rowPaddingX: 16,
  rowPaddingY: 12,
  rowGap: 12,
  valueGap: 6,
  chevronSize: 16,
  noteMarginTop: 12,
  noteGap: 6,
  // "Notifications are turned off" card and its Open Settings button.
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
  optionHeight: 48,
  optionPaddingY: 8,
  buttonsMarginTop: 20,
  buttonGap: 12,
};

// Bible tab: title, the search pill, the testament toggle and the book rows.
export const BIBLE = {
  screenPaddingTop: 14,
  // Space left between the last row and the top of the tab bar.
  bottomGap: 24,
  subtitleGap: 4,
  searchMarginTop: 20,
  toggleMarginTop: 16,
  toggleGap: 8,
  // At least 44px: the minimum tap area. Minimum heights grow with large text.
  toggleHeight: 44,
  togglePaddingX: 16,
  togglePaddingY: 8,
  // The book cards: a 2-column grid (1 column at large text or on narrow
  // phones; see bookGridColumns).
  gridMarginTop: 20,
  gridGap: 10,
  cardPadding: 12,
  cardTextGap: 2,
  // At least TAP_TARGET; grows with large text.
  cardMinHeight: 72,
};

// Chapter grid: numbered cells in the card style.
export const CHAPTER_GRID = {
  columns: 5,
  gap: 10,
  // Tap area never smaller than this, even on narrow phones.
  minCell: 48,
  // Fewer columns at large text, so the numbers fit their cells: three, or
  // two for books with 100 chapters or more (Psalms).
  largeTextColumns: 3,
  largeTextColumnsThreeDigits: 2,
};

// Reading screen: the chapter, then Previous and Next.
export const READER = {
  verseGap: 10,
  titleGap: 12,
  headingMarginTop: 14,
  headingGap: 6,
  navMarginTop: 32,
  navGap: 12,
  // A verse opened from search: scrolled near the top, on a card.
  verseScrollOffset: 12,
  highlightPadX: 10,
  highlightPadY: 6,
  // Each verse's bookmark: one line of scripture tall, so it never spreads
  // the verses apart; the slop makes it a 44pt target.
  bookmarkIcon: 18,
  bookmarkSize: 29,
  bookmarkSlop: 8,
  bookmarkGap: 8,
};

// Saved devotionals (Profile) and saved verses (Bible).
export const SAVED_LIST = {
  sectionMarginTop: 24,
  marginTop: 12,
  padding: 16,
  gap: 12,
  textGap: 4,
  chevronSize: 16,
};

// Read screen (/today): the day's devotional in full. Not in the design;
// built from the same parts as Home and the reader.
export const READ = {
  // The title band at the top: a glow with the curved edge, no image and no
  // warm spot, holding the back button and the day's title.
  bandPaddingBottom: 16,
  // Between sections, and from a heading to its content.
  sectionGap: 32,
  headingGap: 12,
  // The verse card.
  verseCardPadding: 20,
  verseGap: 10,
  quoteSize: 24,
  labelGap: 8,
  // Between paragraphs, and between questions.
  paragraphGap: 14,
  // Reading rows (minimum height: they grow with large text).
  rowHeight: 52,
  rowPaddingX: 16,
  rowPaddingY: 12,
  rowGap: 12,
  rowIconSize: 18,
  chevronSize: 16,
  journalMarginTop: 40,
};

// The Read more card: Read's reflection and prayer, and the prayer on Prayer.
// The collapsed height is READ_MORE_LINES of body text (src/utils/readMore.ts).
export const READ_MORE = {
  cardPadding: 20,
  // The fade into the card's white at the bottom of the collapsed text, in lines.
  fadeLines: 1.5,
  expandMs: 250,
  buttonMarginTop: 6,
  buttonPaddingX: 8,
};

// Earlier days: every past day of the cycle, newest first, as dark cards.
export const EARLIER_DAYS = {
  rowGap: 10,
  rowPadding: 16,
  rowTextGap: 4,
  chevronSize: 16,
};

// Account screens (Step 23): Sign up, the code, Welcome, and their parts
// (TextField, CodeInput, Banner). Heights that hold text are minimums.
export const ACCOUNT = {
  // The berry band at the top: this share of the window height, within these
  // limits (it grows if its contents need more, at large text).
  bandShare: 0.18,
  bandMin: 120,
  bandMax: 180,
  // The white panel under it, to the bottom edge, with rounded top corners.
  panelRadius: 28,
  panelPaddingX: 24,
  panelPaddingTop: 24,
  panelPaddingBottom: 20,
  // On wide screens the panel's content stays this wide, centred.
  contentMaxWidth: 440,
  // The logo in a soft tile, centred in the band.
  logoTile: 56,
  logoTileRadius: 16,
  logoHeight: 32,
  // Between the title and the subtitle at the panel's top.
  headerGap: 4,
  // Under the subtitle, before the banners and fields.
  formTop: 16,
  // Kept free under the main button for "or" and Continue with Apple /
  // Google later (RELEASE-CHECKLIST.md).
  socialSlot: 8,
  fieldGap: 14,
  // A field: its label, the box, then its hint or error.
  labelGap: 6,
  fieldHeight: 48,
  fieldRadius: 12,
  fieldPaddingX: 16,
  fieldBorder: 1,
  fieldBorderFocused: 2,
  fieldIconSize: 20,
  messageGap: 4,
  messageIconSize: 16,
  // The consent line, the main button, and the links under it.
  consentTop: 16,
  buttonTop: 16,
  linksTop: 8,
  linkPaddingX: 8,
  // Banners: errors, offline, info.
  bannerPadding: 14,
  bannerGap: 10,
  bannerIconSize: 20,
  bannerBorder: 1,
  // The six code boxes. A digit fills at most this share of its box's width,
  // so it never spills out at large text (the field itself is read aloud).
  codeTop: 20,
  codeBoxGap: 8,
  codeBoxHeight: 56,
  codeDigitShare: 0.62,
  // Welcome.
  welcomeAvatar: 72,
  welcomeGap: 12,
};

// Not-found and error screens.
export const MESSAGE = {
  titleMarginTop: 24,
  bodyMarginTop: 8,
  buttonsMarginTop: 32,
  buttonGap: 12,
};

// Onboarding: three slides, same layout on each.
export const ONBOARDING = {
  // Above the heading on slide 2, under the safe area (its image is at the bottom).
  textTop: 32,
  // Slide 2: at least this between the text and the image below it.
  imageGapMin: 24,
  // Slide 2: the bottom share of the image that fades into the base.
  imageFadeShare: 0.3,
  // Light your flame: the optional ember image above the heading.
  emberSize: 140,
};

// Bible search: the search pill as the field, results as cards.
export const SEARCH = {
  headerGap: 8,
  // The 44px clear button plus this padding fits the pill's 52px.
  fieldPaddingY: 4,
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
  cardPadding: 16,
  cardGap: 12,
  rowGap: 4,
  countMarginBottom: 4,
  limitMarginTop: 16,
  // Typing must pause this long before a word search runs. The minimum query
  // length and the result limit live in src/content/bible/search.ts.
  debounceMs: 300,
};

// Write/edit screen: the glow band, a raised editor and the Save button.
export const JOURNAL_ENTRY = {
  editorMarginTop: 8,
  // At very large text the screen scrolls rather than squeeze the editor below this.
  editorMinHeight: 160,
  editorPadding: 16,
  footerMarginTop: 14,
  saveMarginTop: 14,
};

// Home screen measurements, from the design.
export const HOME = {
  // Header, on the dark base above the glow: the avatar and "Welcome back".
  headerPaddingTop: 12,
  headerGap: 12,
  // The glow, below "This week". The verse cards start cardsTopGap below its
  // top (where it is still the plain dark base) and cover the rest of it,
  // down past the curved edge.
  glowBehindCards: 170,
  cardsTopGap: 24,
  // Verse carousel: today's card is this share of the screen width, so the
  // cards either side peek in. They snap one card at a time.
  cardWidthShare: 0.78,
  cardGap: 12,
  // Above the cards: the "Today" pill, shown when another day is centred.
  // The row keeps its height either way, so the cards never move.
  todayPillRow: 52,
  todayPillPaddingX: 18,
  cardPadding: 20,
  cardRowGap: 10,
  // The cards either side, at rest (none of this with Reduce Motion). The
  // fade keeps their text at 4.5:1 (theme.test.ts checks).
  sideCardScale: 0.92,
  sideCardOpacity: 0.85,
  quoteSize: 28,
  lockIconSize: 22,
  listenIconSize: 16,
  listenPaddingX: 14,
  // Verse size by length, on this card and on Read: up to verseShortMax
  // characters at TYPE_ROLES.verse, up to verseMediumMax at cardVerseMedium,
  // longer at cardVerseLong.
  cardVerseMedium: { fontSize: 16, lineHeight: 26 },
  cardVerseLong: { fontSize: 15, lineHeight: 24 },
  // The sections below the carousel.
  sectionGap: 28,
  // This week
  weekRowMarginTop: 12,
  dayGap: 7,
  daySize: 40,
  dayLabelGap: 4,
  dayRing: 1.5,
  todayRing: 2,
  checkSize: 17,
  // The two info cards sit side by side from this width (and below 1.5x text).
  infoCardsSideBySideFrom: 360,
  bottomGap: 24,
  // Verse size by length, on Home's card and on Read (see cardVerseStyle).
  verseShortMax: 140,
  verseMediumMax: 260,
  // The sign-up banner for "Maybe later" (SignupPrompt), above This week.
  promptPadding: 16,
  promptGap: 12,
  promptCloseIcon: 20,
  // How far the close button's 44pt target reaches into the card's padding.
  promptCloseInset: 8,
  // Fade in (none with Reduce Motion).
  promptFadeMs: 250,
};

// The Save and Share pills on the white verse cards (Home's today card and Read).
export const CARD_PILL = {
  iconSize: 18,
  gap: 8,
  paddingX: 16,
};

// Bible stories: the Stories tab's list and locked card, and the reader.
export const STORIES = {
  // The list: between the hero and the first card, and between cards.
  listTop: 8,
  cardGap: 16,
  cardPadding: 16,
  cardTextGap: 4,
  // Covers and passage pictures are 4:3 (1200x900 from the build script).
  artAspect: 4 / 3,
  // The locked card's lock badge on its cover.
  lockBadge: 44,
  lockIconSize: 20,
  // The locked card's cover is dimmed: it is a promise, not yet a story.
  lockedCoverOpacity: 0.55,
  // The reader: the cards' margin from the screen's edges, and inside.
  readerCardMargin: 20,
  readerCardPadding: 20,
  readerTextGap: 16,
  // The segmented progress bar.
  progressHeight: 4,
  progressGap: 4,
  progressMarginY: 12,
  // Previous and Next under the cards.
  stepGap: 12,
  stepMarginTop: 16,
  // The final card: between the reference buttons.
  refGap: 12,
  // Reactions on the final card: pills at least TAP_TARGET tall, wrapping
  // onto more lines with large text.
  reactionsTop: 8,
  reactionGap: 8,
  reactionPadX: 16,
  reactionIconSize: 20,
  reactionIconGap: 6,
  reactionBorder: 1.5,
  // The tap's pop: up to this scale and back.
  reactionPopScale: 1.25,
  reactionPopUpMs: 110,
  reactionPopDownMs: 170,
  // The list card's small totals.
  totalsIconSize: 14,
  totalsGap: 12,
  totalsIconGap: 4,
};
