import { COLORS } from './colors';

// Shared sizes: buttons, large text, stack screens, radii, spacing, shadows,
// the back button and the logo. Per-screen measurements are in screens.ts.

// Pill buttons (PillButton) share one height; their text is TYPE_ROLES.label.
// Primary ones are COLORS.accent with COLORS.onAccent text; secondary ones are
// the card surface with a white label.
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
  // Tab labels and the avatar's initial grow no more than this. Each tab keeps
  // its full name for screen readers.
  tabLabelMaxScale: 1.3,
  // Screen titles (Read, Prayer) never grow past this size in points, so the
  // widest word in any day's title ("Discouragement") fits a 375pt screen
  // without breaking. See titleStyle and titleStyle.test.ts.
  titleMaxSize: 38,
};

// Screens outside the tabs: the back button, then the title this far below it.
// From the top safe area to the title: BACK_BUTTON.size + titleGap = 50.
export const STACK_SCREEN = {
  titleGap: 6,
  // Below the title, inside the glow band (ScreenHeader).
  bandPaddingBottom: 16,
  // Between the band and the screen's content.
  contentTop: 8,
  bottomGap: 24,
};

export const RADIUS = {
  // Cards and rows on the dark base, the chapter cells, the editor.
  card: 16,
  // Home's white verse cards.
  verseCard: 20,
  // Images inside cards, the highlighted passage in the reader.
  image: 12,
  // The top corners of bottom sheets.
  sheet: 24,
  pill: 999,
};

// The spacing scale. `screen` is every screen's side margin.
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 20,
};

// The smallest tap area for any control.
export const TAP_TARGET = 44;

// Shadows, as CSS box-shadow strings (React Native draws them on iOS,
// Android and web).
export const BOX_SHADOW = {
  card: '0 4px 16px rgba(0,0,0,0.25)',
  // The white card that floats over the glow's curved edge.
  floating: '0 12px 32px rgba(0,0,0,0.35)',
  // A soft pink halo around accent buttons.
  accentGlow: '0 8px 24px rgba(254,52,154,0.45)',
};

// Back arrow used on screens outside the tabs.
export const BACK_BUTTON = {
  size: 44,
  iconSize: 22,
};

// The ministry's butterfly-and-leaf mark beside the app name (Home and onboarding).
export const BRAND = {
  logoHeight: 32,
  // Larger mark on the not-found and error screens.
  messageLogoHeight: 64,
};

// The docked tab bar: icon above label. Its content height follows the label,
// which grows up to LARGE_TEXT.tabLabelMaxScale; tabBarLayout.ts adds the
// bottom safe area.
export const TAB_BAR = {
  // The hairline along the top; it is part of the bar's height.
  borderTopWidth: 1,
  paddingTop: 8,
  iconSize: 24,
  labelGap: 2,
  paddingBottom: 6,
  // Below the labels when the phone has no bottom safe area.
  minBottomPadding: 8,
};

// The redesign's building blocks (src/components). Heights that hold text are
// minimum heights, so they grow with large text.
export const BLOCK = {
  sectionHeaderGap: 12,
  searchPillHeight: 52,
  searchPaddingX: 18,
  searchIconSize: 18,
  searchIconGap: 10,
  infoCardPadding: 16,
  infoCardGap: 4,
  infoImageAspect: 16 / 9,
  infoImageGap: 12,
  pillButtonPaddingX: 24,
  roundButton: 72,
  roundIconSize: 28,
  roundIconStroke: 2.2,
  dot: 8,
  dotActiveWidth: 24,
  dotGap: 8,
  avatar: 48,
  // The initial's size, and the logo mark's height, as shares of the circle.
  avatarInitialShare: 0.42,
  avatarLogoShare: 0.56,
};

// The white card, as on Home's today's-verse card: Read's reflection and
// prayer, the prayer on Prayer, and the Bible's book cards share it. Text on
// it is COLORS.ink, inkMuted, or accentOnLight for small accent text (all at
// least 4.5:1 on white and on whitePressed; theme.test.ts checks).
export const WHITE_CARD = {
  borderRadius: RADIUS.verseCard,
  backgroundColor: COLORS.white,
  boxShadow: BOX_SHADOW.floating,
} as const;
