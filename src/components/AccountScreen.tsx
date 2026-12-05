import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Href } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { DECORATIVE, DECORATIVE_SVG, svgId } from '@/components/decorative';
import { LogoMark } from '@/components/LogoMark';
import { ACCOUNT, COLORS, GLOW, LARGE_TEXT, SPACE, TYPE_ROLES } from '@/constants/theme';

type Props = {
  title: string;
  /** One line under the title. */
  subtitle?: string;
  /** A back button in the band, going here when there is nothing to go back to. */
  back?: Href;
  /** In place of the logo tile (Welcome: the person's initial). */
  badge?: ReactNode;
  children: ReactNode;
};

// The title grows with large text up to LARGE_TEXT.titleMaxSize points, so
// the widest word ("account") still fits a 375pt screen.
const TITLE_MAX_SCALE = LARGE_TEXT.titleMaxSize / TYPE_ROLES.h2.fontSize;

// Room kept under a focused field when the keyboard opens, for its hint or error.
const BELOW_FIELD = 64;

// The band's warm spot, against the heroes' (1): only a hint of light.
const BAND_WARMTH = 0.45;

/** The band's height, safe area included (ACCOUNT.bandShare of the window, within its limits). */
export const accountBandHeight = (windowHeight: number) =>
  Math.round(Math.min(ACCOUNT.bandMax, Math.max(ACCOUNT.bandMin, windowHeight * ACCOUNT.bandShare)));

/**
 * The frame of every account screen (Sign up, the code, Log in, Welcome,
 * and the password screens to come): a short berry band with a soft glow,
 * the logo tile and the back arrow, then a white panel with rounded top
 * corners down to the bottom edge, holding the title, the subtitle and the
 * form. Text on the panel uses ink, inkMuted and accentOnLight.
 *
 * Everything scrolls together when the content is taller than the screen
 * (large text), and moves up out of the keyboard's way.
 */
export function AccountScreen({ title, subtitle, back, badge, children }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const viewport = useRef<ViewInstance>(null);
  const offset = useRef(0);

  // When the keyboard opens, scroll the focused field (and the line under it)
  // into the space above it, so it is never hidden.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input || !viewport.current) return;
      viewport.current.measureInWindow((_vx, vy, _vw, vh) => {
        input.measureInWindow((_x, y, _w, h) => {
          const below = y + h + BELOW_FIELD - (vy + vh);
          const above = vy + insets.top + ACCOUNT.panelPaddingTop - y;
          const by = below > 0 ? below : above > 0 ? -above : 0;
          if (by) scroll.current?.scrollTo({ y: Math.max(0, offset.current + by), animated: true });
        });
      });
    });
    return () => sub.remove();
  }, [insets.top]);

  return (
    // Padding on both platforms, as the journal editor: with edge-to-edge
    // Android the window no longer shrinks for the keyboard by itself.
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      {/* Behind the scroll view: berry above, white below, so pulling past
          either end shows the colour already there. */}
      <View style={styles.topFill} {...DECORATIVE} />
      <View ref={viewport} style={styles.fill} collapsable={false}>
        <ScrollView
          ref={scroll}
          onScroll={(e) => {
            offset.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          style={styles.fill}
          contentContainerStyle={styles.page}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Band height={accountBandHeight(height)} safeTop={insets.top} back={back}>
            {badge ?? (
              <View style={styles.logoTile} {...DECORATIVE}>
                <LogoMark height={ACCOUNT.logoHeight} />
              </View>
            )}
          </Band>
          <View
            style={[
              styles.panel,
              {
                paddingLeft: insets.left + ACCOUNT.panelPaddingX,
                paddingRight: insets.right + ACCOUNT.panelPaddingX,
                paddingBottom: insets.bottom + ACCOUNT.panelPaddingBottom,
              },
            ]}
          >
            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={TITLE_MAX_SCALE}>
                  {title}
                </Text>
                {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
              </View>
              <View style={styles.body}>{children}</View>
            </View>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * The berry band: the glow's dark-to-berry fade with a soft warm spot behind
 * the logo. It reaches panelRadius further down, behind the panel's rounded
 * corners, and grows if its contents need more room. Static, so Reduce
 * Motion needs no change.
 */
function Band({
  height,
  safeTop,
  back,
  children,
}: {
  height: number;
  safeTop: number;
  back?: Href;
  children: ReactNode;
}) {
  const reactId = useId();
  const baseId = svgId(reactId, 'band-base');
  const warmId = svgId(reactId, 'band-warm');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === h ? s : { width, height: h }));
  };

  return (
    <View
      style={[styles.band, { minHeight: height + ACCOUNT.panelRadius, paddingTop: safeTop }]}
      onLayout={onLayout}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none" {...DECORATIVE}>
        {size.width > 0 && (
          <Svg width={size.width} height={size.height} {...DECORATIVE_SVG}>
            <Defs>
              <LinearGradient id={baseId} x1="0" y1="0" x2="0" y2="1">
                {GLOW.base.map((s) => (
                  <Stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                ))}
              </LinearGradient>
              <RadialGradient id={warmId} cx="50%" cy="60%" rx="45%" ry="55%">
                {GLOW.warm.map((s) => (
                  <Stop
                    key={s.offset}
                    offset={s.offset}
                    stopColor={s.color}
                    stopOpacity={s.opacity * BAND_WARMTH}
                  />
                ))}
              </RadialGradient>
            </Defs>
            <Rect width={size.width} height={size.height} fill={`url(#${baseId})`} />
            <Rect width={size.width} height={size.height} fill={`url(#${warmId})`} />
          </Svg>
        )}
      </View>
      {back && (
        <View style={[styles.back, { top: safeTop }]}>
          <BackButton fallback={back} />
        </View>
      )}
      <View style={styles.bandCentre}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  topFill: {
    ...StyleSheet.absoluteFill,
    bottom: '50%',
    backgroundColor: COLORS.background,
  },
  fill: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
  },
  band: {
    paddingBottom: ACCOUNT.panelRadius,
  },
  back: {
    position: 'absolute',
    left: SPACE.screen,
    zIndex: 1,
  },
  // The logo, centred in the band below the status bar.
  bandCentre: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACE.sm,
  },
  logoTile: {
    width: ACCOUNT.logoTile,
    height: ACCOUNT.logoTile,
    borderRadius: ACCOUNT.logoTileRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.blushTile,
  },
  panel: {
    flexGrow: 1,
    marginTop: -ACCOUNT.panelRadius,
    paddingTop: ACCOUNT.panelPaddingTop,
    borderTopLeftRadius: ACCOUNT.panelRadius,
    borderTopRightRadius: ACCOUNT.panelRadius,
    backgroundColor: COLORS.white,
  },
  content: {
    width: '100%',
    maxWidth: ACCOUNT.contentMaxWidth,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    gap: ACCOUNT.headerGap,
  },
  title: {
    ...TYPE_ROLES.h2,
    color: COLORS.ink,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPE_ROLES.body,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  body: {
    paddingTop: ACCOUNT.formTop,
  },
});
