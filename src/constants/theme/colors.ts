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
  // The quiet (secondary) pill button's edge, a little clearer on the base.
  borderStrong: 'rgba(255,255,255,0.16)',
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
  // Account screens: field errors and error banners (text and edges), and
  // the check on a valid field. Never the only sign: an icon and words go
  // with them.
  error: '#FF8A8A',
  success: '#7EDDA6',
  // The same on the account screens' white card.
  errorOnLight: '#B3261E',
  // The red Delete account button (errorOnLight) while pressed: darker, on white.
  dangerPressed: '#8F1E18',
  successOnLight: '#1E7A46',
  // The account card's field and code box edges: the lightest neutral grey
  // that still reaches 3:1 on white, so the boxes can be seen.
  fieldEdgeOnLight: '#949494',
  // The soft tile behind the logo mark on the account card. Holds no text.
  blushTile: '#FFE3EC',
  // Non-text shapes that show a state need 3:1 against what is behind them.
  // Each is the darkest neutral grey that reaches it (see theme.test.ts).
  // Off switch track, on the Reminders card (surface).
  switchTrackOff: '#666666',
  // Onboarding dots for the slides you are not on, on the background.
  dotInactive: '#606060',
};

// The search pill and other dark translucent fields on the base.
export const FIELD = {
  fill: 'rgba(255,255,255,0.08)',
  fillPressed: 'rgba(255,255,255,0.14)',
  border: 'rgba(255,255,255,0.14)',
};

// Controls that can't be used yet (no audio, no secure storage) are dimmed.
export const DISABLED_OPACITY = 0.4;
