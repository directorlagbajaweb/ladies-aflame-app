import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { WHITE_CARD } from '@/constants/theme';

/**
 * The white card, as on Home's today's-verse card (WHITE_CARD). Text on it
 * uses COLORS.ink, inkMuted, or accentOnLight for small accent text.
 */
export function WhiteCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[WHITE_CARD, style]}>{children}</View>;
}
