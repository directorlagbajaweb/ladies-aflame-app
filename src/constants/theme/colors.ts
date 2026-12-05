// Colours. Deep berry base; the hot pink accent is only for things people tap.
// Every pair that text or a state shape uses is checked in theme.test.ts.

export const COLORS = {
  // Base of every screen.
  background: '#1C0A16',
  // Cards, rows and sheets on the base.
  surface: '#2A1222',
  // Rows and inputs inside cards, sheets.
  raised: '#38192E',
  // Thin card edges and dividers. Decorative, so it has no contrast target.
  border: 'rgba(255,255,255,0.08)',
  text: '#FFFFFF',
  // Long reading text: the prayer, Read's paragraphs.
  textSoft: 'rgba(255,255,255,0.86)',
  // Secondary lines, captions, the day letters under the week row.
  muted: '#BBA6B4',
  // Small labels on the dark base (dates, notices, references), and the glow.
  blush: '#FFC4D6',
  // Glow only. Never under text (theme.test.ts checks).
  peach: '#FFD2B6',
  rose: '#FF8FB8',
  // The darkest stop of the glow, where header text may sit.
  glowTop: '#3E1533',
  // The glow's deepest berry, where it meets the curved edge.
  glowDeep: '#7A2A5C',
  // The logo's hot pink (sampled from assets/brand/logo-source.png). Only for
  // things to tap: main buttons, the active tab, the "on" switch.
  accent: '#FE349A',
  // Pressed: a little lighter, which a dark theme reads as "lit". Darker
  // pinks fail 4.5:1 for the dark label and for links; this keeps white
  // arrows above 3:1.
  accentPressed: '#FE4CA6',
  // Text and icons on accent fills. White on the accent is only 3.4:1.
  onAccent: '#1C0A16',
  // The accent on white, where #FE349A is only 3.4:1.
  accentOnLight: '#C3126C',
  // The floating white card, and its text.
  white: '#FFFFFF',
  // The white card while pressed.
  whitePressed: '#F3E6EE',
  ink: '#2A0F20',
  inkMuted: '#6B5664',
  tabBar: '#14070F',
  // Non-text shapes that show a state need 3:1 against what is behind them.
  // Each is the darkest neutral grey that reaches it (see theme.test.ts).
  // Off switch track, on the glass card (GLASS.fill over the background).
  switchTrackOff: '#757575',
  // Onboarding dots for the slides you are not on, on the background.
  dotInactive: '#606060',
};

// Translucent white used over the dark Home card and header.
export const WHITE_ALPHA = {
  todayHalo: 'rgba(255,255,255,0.06)',
  cardBorder: 'rgba(255,255,255,0.08)',
  tagText: 'rgba(255,255,255,0.88)',
  // Prayer orb
  orbFill: 'rgba(255,255,255,0.08)',
  orbRing: 'rgba(255,255,255,0.08)',
  orbInnerFill: 'rgba(255,255,255,0.04)',
  // Barely-there edge on dark cards (Journal cards, Home header buttons).
  faintBorder: 'rgba(255,255,255,0.025)',
  // Profile streak card fill.
  streakFill: 'rgba(255,255,255,0.1)',
};

// The search pill and other dark translucent fields on the base.
export const FIELD = {
  fill: 'rgba(255,255,255,0.08)',
  fillPressed: 'rgba(255,255,255,0.14)',
  border: 'rgba(255,255,255,0.14)',
};

// Frosted glass used for buttons, chips and badges over content.
export const GLASS = {
  fill: 'rgba(255,255,255,0.12)',
  fillPressed: 'rgba(255,255,255,0.2)',
  border: 'rgba(255,255,255,0.18)',
};

// Lighter, smaller glass for the tag chips on the Home card.
export const CHIP_GLASS = {
  fill: 'rgba(255,255,255,0.14)',
  border: 'rgba(255,255,255,0.12)',
};

// Darker glass for the floating bottom navigation bar: COLORS.tabBar, translucent.
export const NAV_GLASS = {
  fill: 'rgba(20,7,15,0.42)',
  border: 'rgba(255,255,255,0.16)',
  inactiveIcon: 'rgba(255,255,255,0.85)',
};

// Controls that can't be used yet (no audio, no secure storage) are dimmed.
export const DISABLED_OPACITY = 0.4;
