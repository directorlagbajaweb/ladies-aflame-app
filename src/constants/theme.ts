import type { TextStyle } from 'react-native';

// Design values for Ladies Aflame. Source of truth: the Figma Make prototype.

export const COLORS = {
  background: '#09090A',
  surface: '#161617',
  border: '#3A3A3F',
  text: '#F4F4F6',
  muted: '#8E8E98',
  pink: '#E91E8C',
  gold: '#C9A84C',
};

// Frosted glass used for buttons, chips and badges over content.
export const GLASS = {
  fill: 'rgba(255,255,255,0.12)',
  border: 'rgba(255,255,255,0.18)',
};

// Darker glass for the floating bottom navigation bar.
export const NAV_GLASS = {
  fill: 'rgba(28,28,32,0.42)',
  border: 'rgba(255,255,255,0.16)',
};

export const RADIUS = {
  card: 20,
  homeCard: 30,
};

export const SPACING = {
  screenX: 22,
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
  },
  body: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
  },
} satisfies Record<string, TextStyle>;
