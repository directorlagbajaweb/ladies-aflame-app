import { Platform, type ViewProps } from 'react-native';
import type { SvgProps } from 'react-native-svg';

/** Hides a View and everything in it from screen readers (images, glows, curves). */
export const DECORATIVE: ViewProps = {
  accessibilityElementsHidden: true, // iOS VoiceOver
  importantForAccessibility: 'no-hide-descendants', // Android TalkBack
  'aria-hidden': true, // web
};

// On web, react-native-svg passes props straight to the <svg> element, where
// only aria-hidden is valid; `accessible` would be rejected by React as a
// non-boolean DOM attribute.
export const DECORATIVE_SVG: SvgProps =
  Platform.OS === 'web'
    ? { 'aria-hidden': true }
    : {
        accessible: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
      };

/** A React useId value made safe for an SVG id and url(#id) (no colons). */
export const svgId = (reactId: string, name: string) =>
  `${name}-${reactId.replace(/[^A-Za-z0-9_-]/g, '')}`;
