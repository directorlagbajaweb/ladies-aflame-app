import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { DECORATIVE_SVG } from '@/components/decorative';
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
  'play',
  'chevron',
  'back',
  'trash',
  'lock',
  'plus',
  'close',
  'arrow',
  'quote',
  'stories',
  'sparkle',
  'eye',
  'eyeOff',
  'alert',
  'mail',
  'wifiOff',
  'heart',
  'prayingHands',
  'share',
  'bookmark',
  'bookmarkFilled',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

type Draw = (color: string, strokeWidth: number) => ReactNode;

const BOOKMARK = 'M6.5 5.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15L12 16.6l-5.5 3.9v-15Z';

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
  // Right arrow, for the round Next button.
  arrow: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4.5 12h15M13.5 6l6 6-6 6"
    />
  ),
  // Opening quote marks, solid, for the verse card.
  quote: (c) => (
    <Path
      fill={c}
      d="M10.5 6.5H6.8a2.8 2.8 0 0 0-2.8 2.8v3.4c0 1.1.9 2 2 2h2c-.2 1.7-1.2 2.8-3 3.3l.7 1.7c3.4-1 4.8-3.6 4.8-7.2v-6Zm9.5 0h-3.7a2.8 2.8 0 0 0-2.8 2.8v3.4c0 1.1.9 2 2 2h2c-.2 1.7-1.2 2.8-3 3.3l.7 1.7c3.4-1 4.8-3.6 4.8-7.2v-6Z"
    />
  ),
  // A closed book with a bookmark ribbon: Bible stories.
  stories: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="M5 6.5a3 3 0 0 1 3-3h11v14H8a3 3 0 0 0-3 3v-14Z"
      />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M5 20.5a3 3 0 0 1 3-3h11v3" />
      <Path stroke={c} strokeWidth={w} strokeLinejoin="round" d="M10 3.5v6.5l2-1.5 2 1.5V3.5" />
    </>
  ),
  // Show password.
  eye: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinejoin="round"
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
      />
      <Circle stroke={c} strokeWidth={w} cx={12} cy={12} r={3} />
    </>
  ),
  // Hide password: the eye, struck through.
  eyeOff: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.9 5.8c.7-.2 1.4-.3 2.1-.3 6 0 9.5 6.5 9.5 6.5s-.9 1.7-2.6 3.4M6.6 7.1C4 8.9 2.5 12 2.5 12S6 18.5 12 18.5c1.8 0 3.3-.6 4.6-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2"
      />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="m4 4 16 16" />
    </>
  ),
  // A problem: a circle with an exclamation mark (error messages and banners).
  alert: (c, w) => (
    <>
      <Circle stroke={c} strokeWidth={w} cx={12} cy={12} r={9} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="M12 7.5v5.5" />
      <Circle fill={c} cx={12} cy={16.4} r={1.1} />
    </>
  ),
  // An envelope (the code screen).
  mail: (c, w) => (
    <>
      <Rect stroke={c} strokeWidth={w} x={3} y={5.5} width={18} height={13} rx={2.5} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" d="m4 7.5 8 6 8-6" />
    </>
  ),
  // Offline: a Wi-Fi fan, struck through.
  wifiOff: (c, w) => (
    <>
      <Path
        stroke={c}
        strokeWidth={w}
        strokeLinecap="round"
        d="M2.5 9a14 14 0 0 1 19 0M5.5 12.3a9.5 9.5 0 0 1 13 0M8.6 15.5a5 5 0 0 1 6.8 0"
      />
      <Circle fill={c} cx={12} cy={18.8} r={1.2} />
      <Path stroke={c} strokeWidth={w} strokeLinecap="round" d="m4 4 16 16" />
    </>
  ),
  // Reactions on Bible stories (the flame is above).
  heart: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinejoin="round"
      d="M12 19.5s-7.5-4.4-7.5-10a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.6c0 5.6-7.5 10-7.5 10Z"
    />
  ),
  // Two hands pressed together, fingers up, with the cuffs of the sleeves.
  prayingHands: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 3.8c-1 .5-1.6 1.6-1.6 2.9v5.1l-3.1 3.1a2.4 2.4 0 0 0-.7 1.7V20M12 3.8c1 .5 1.6 1.6 1.6 2.9v5.1l3.1 3.1c.5.4.7 1 .7 1.7V20M12 3.8v13.4M4.5 20h4.3M15.2 20h4.3"
    />
  ),
  // An arrow rising out of a tray: share.
  share: (c, w) => (
    <Path
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 15V3.5M7.8 7.5 12 3.5l4.2 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
    />
  ),
  // Not saved, and saved.
  bookmark: (c, w) => (
    <Path stroke={c} strokeWidth={w} strokeLinejoin="round" d={BOOKMARK} />
  ),
  bookmarkFilled: (c, w) => (
    <Path fill={c} stroke={c} strokeWidth={w} strokeLinejoin="round" d={BOOKMARK} />
  ),
  // A four-point star with a small one beside it.
  sparkle: (c) => (
    <>
      <Path fill={c} d="m10.5 3 1.7 5.3 5.3 1.7-5.3 1.7-1.7 5.3-1.7-5.3L3.5 10l5.3-1.7L10.5 3Z" />
      <Path fill={c} d="m18 14 .9 2.6 2.6.9-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9L18 14Z" />
    </>
  ),
};

// Icons are decorative: the button or text next to them carries the label, so
// screen readers skip them.

export function Icon({ name, size = 20, color = COLORS.text, strokeWidth = 1.8 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE_SVG}>
      {ICONS[name](color, strokeWidth)}
    </Svg>
  );
}
