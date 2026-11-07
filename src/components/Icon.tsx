import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, Path, Rect, type SvgProps } from 'react-native-svg';

import { COLORS } from '@/constants/theme';

export const ICON_NAMES = [
  'flame',
  'book',
  'headphones',
  'journal',
  'person',
  'search',
  'bell',
  'check',
  'pray',
  'play',
  'chevron',
  'back',
  'trash',
  'lock',
  'plus',
  'camera',
  'close',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

type Draw = (color: string, strokeWidth: number) => ReactNode;

// Every icon is drawn on a 24×24 grid. Outline icons use `strokeWidth`;
// flame and play are solid; check keeps its own heavier stroke.
const ICONS: Record<IconName, Draw> = {
  flame: (c) => (
    <Path
      fill={c}
      d="M13.1 2.5c.4 3.4-1.6 4.8-3 6.5-1.4 1.6-2 3-1.1 5.1.5-1.8 1.6-2.7 2.8-3.9.2 2.1 3.2 3.4 1.8 7.3 1.8-1 3-2.8 3.2-4.8.4 1.1.6 2.1.6 3.1 0 3.2-2.4 5.7-5.5 5.7s-5.5-2.5-5.5-5.7c0-5.2 5.1-7.1 6.7-13.3Z"
    />
  ),
  book: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="M3.5 5.2c3.5-.6 6.2.2 8.5 2.4 2.3-2.2 5-3 8.5-2.4v13.1c-3.4-.6-6.1.1-8.5 2-2.4-1.9-5.1-2.6-8.5-2V5.2Z"
      />
      <Path stroke={c} strokeWidth={w} d="M12 7.7v12.4" />
    </>
  ),
  headphones: (c, w) => (
    <>
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <Path
        stroke={c}
        strokeWidth={w}
        d="M4 12.5h2.2c.7 0 1.3.6 1.3 1.3v4.4c0 .7-.6 1.3-1.3 1.3h-.9c-1 0-1.8-.8-1.8-1.8v-4.8c0-.2.2-.4.5-.4ZM20 12.5h-2.2c-.7 0-1.3.6-1.3 1.3v4.4c0 .7.6 1.3 1.3 1.3h.9c1 0 1.8-.8 1.8-1.8v-4.8c0-.2-.2-.4-.5-.4Z"
      />
    </>
  ),
  journal: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="m5 19 3.8-.9L19 7.9a1.8 1.8 0 0 0 0-2.6l-.3-.3a1.8 1.8 0 0 0-2.6 0L5.9 15.2 5 19Z"
      />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="m14.6 6.5 2.9 2.9M5 21h14" />
    </>
  ),
  person: (c, w) => (
    <>
      <Circle stroke={c} strokeWidth={w} cx={12} cy={8} r={3.4} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M5 20c.6-4 2.9-6 7-6s6.4 2 7 6" />
    </>
  ),
  search: (c, w) => (
    <>
      <Circle stroke={c} strokeWidth={w} cx={10.8} cy={10.8} r={6.4} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="m16 16 4 4" />
    </>
  ),
  bell: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="M18.2 9.8c0-3.7-2.1-6-6.2-6s-6.2 2.3-6.2 6c0 5-2.1 5.4-2.1 6.7 0 .8.7 1.3 1.7 1.3h13.2c1 0 1.7-.5 1.7-1.3 0-1.3-2.1-1.7-2.1-6.7Z"
      />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M9.5 20c.7.7 1.5 1 2.5 1s1.8-.3 2.5-1" />
    </>
  ),
  check: (c) => (
    <Path
      stroke={c}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m6.5 12.2 3.5 3.5 7.8-8"
    />
  ),
  pray: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.2 19.7c-1.2-1.7-1.4-3.4-.6-5.2l2-4.3c.4-.8 1.4-.9 1.9-.2.3.4.3.9.1 1.3l-1.2 2.5 1.7-1.8V5.3c0-.7.5-1.2 1.2-1.2s1.2.5 1.2 1.2v5.9l1.1-1.4c.5-.6 1.5-.5 1.9.2.2.4.2.9-.1 1.3l-3.3 5.3v3.1"
      />
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinecap="round"
        d="M8.6 20h6.1M8.7 4.2 7.5 2.5M18.4 5l1.7-1M18.2 8.2l2 .2"
      />
    </>
  ),
  play: (c) => <Path fill={c} d="m9 6.5 9 5.5-9 5.5v-11Z" />,
  chevron: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m9 5.5 6.5 6.5L9 18.5"
    />
  ),
  // An X, for clearing a text field.
  close: (c, w) => (
    <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="m7 7 10 10M17 7 7 17" />
  ),
  // The chevron mirrored, for the back button on the write screen.
  back: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m15 5.5-6.5 6.5 6.5 6.5"
    />
  ),
  trash: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5.5 7.5h13M9 4.5h6M7.2 7.5l.7 12h8.2l.7-12M10 11v5M14 11v5"
    />
  ),
  lock: (c, w) => (
    <>
      <Rect stroke={c} strokeWidth={w} x={5} y={10} width={14} height={10} rx={2.5} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M8.2 10V7.3a3.8 3.8 0 0 1 7.6 0V10" />
    </>
  ),
  plus: (c, w) => (
    <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M12 5v14M5 12h14" />
  ),
  camera: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="M4.2 8.1h3l1.4-2.2h6.8l1.4 2.2h3v10.2H4.2V8.1Z"
      />
      <Circle stroke={c} strokeWidth={w} cx={12} cy={13.1} r={3.1} />
    </>
  ),
};

// Icons are decorative: the button or text next to them carries the label, so
// screen readers skip them. On web, react-native-svg passes props straight to
// the <svg> element, where only aria-hidden is valid; `accessible` would be
// rejected by React as a non-boolean DOM attribute.
const HIDDEN_FROM_SCREEN_READERS: SvgProps =
  Platform.OS === 'web'
    ? { 'aria-hidden': true }
    : {
        accessible: false,
        accessibilityElementsHidden: true, // iOS VoiceOver
        importantForAccessibility: 'no-hide-descendants', // Android TalkBack
      };

export function Icon({ name, size = 20, color = COLORS.text, strokeWidth = 1.8 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...HIDDEN_FROM_SCREEN_READERS}>
      {ICONS[name](color, strokeWidth)}
    </Svg>
  );
}
