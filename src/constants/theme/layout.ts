// Shared sizes: buttons, large text, stack screens, radii, spacing, shadows,
// the back button and the logo. Per-screen measurements are in screens.ts.

// The main pill buttons (onboarding, Save, Done, Try again, the reading
// screen's buttons, Go to Home) share one height; their text is TYPE.button.
// Main buttons are COLORS.accent with COLORS.onAccent text; secondary ones are glass.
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
  // Accent main buttons: Home's Read button, the Prayer play button.
  mainButton: {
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
