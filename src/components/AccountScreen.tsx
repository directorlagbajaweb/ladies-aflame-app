import { useEffect, useRef, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';

import { BackButton } from '@/components/BackButton';
import { DECORATIVE } from '@/components/decorative';
import { LogoMark } from '@/components/LogoMark';
import { ACCOUNT, COLORS, LARGE_TEXT, TYPE_ROLES, WHITE_CARD } from '@/constants/theme';

type Props = {
  title: string;
  /** One line under the title. */
  subtitle?: string;
  /** A back button above the card, going here when there is nothing to go back to. */
  back?: Href;
  /** In place of the logo tile (Welcome: the person's initial). */
  badge?: ReactNode;
  children: ReactNode;
};

// The title grows with large text up to LARGE_TEXT.titleMaxSize points, so
// the widest word ("account") still fits the card on a 375pt screen.
const TITLE_MAX_SCALE = LARGE_TEXT.titleMaxSize / TYPE_ROLES.h2.fontSize;

// Room kept under a focused field when the keyboard opens, for its hint or error.
const BELOW_FIELD = 64;

/**
 * The frame of every account screen (Sign up, the code, Log in, Welcome,
 * and the password screens to come): a white card centred on the dark berry
 * page, with the logo in a soft tile, the title and a subtitle at its top.
 * Text on it uses ink, inkMuted and accentOnLight.
 *
 * The page scrolls whenever the card is taller than the screen (large text)
 * and moves up out of the keyboard's way, so the card never sits under it.
 */
export function AccountScreen({ title, subtitle, back, badge, children }: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const viewport = useRef<ViewInstance>(null);
  const offset = useRef(0);

  // When the keyboard opens, scroll the focused field (and the line under it)
  // into the space above it, so it is never hidden (large text makes the card
  // taller than the screen).
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input || !viewport.current) return;
      viewport.current.measureInWindow((_vx, vy, _vw, vh) => {
        input.measureInWindow((_x, y, _w, h) => {
          const below = y + h + BELOW_FIELD - (vy + vh);
          const above = vy + ACCOUNT.pageMarginY - y;
          const by = below > 0 ? below : above > 0 ? -above : 0;
          if (by) scroll.current?.scrollTo({ y: Math.max(0, offset.current + by), animated: true });
        });
      });
    });
    return () => sub.remove();
  }, []);

  return (
    // Padding on both platforms, as the journal editor: with edge-to-edge
    // Android the window no longer shrinks for the keyboard by itself.
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View ref={viewport} style={styles.screen} collapsable={false}>
      <ScrollView
        ref={scroll}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        style={styles.screen}
        contentContainerStyle={[
          styles.page,
          {
            paddingTop: insets.top + (back ? 0 : ACCOUNT.pageMarginY),
            paddingBottom: insets.bottom + ACCOUNT.pageMarginY,
            paddingLeft: insets.left + ACCOUNT.pageMarginX,
            paddingRight: insets.right + ACCOUNT.pageMarginX,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {back && (
          <View style={styles.backRow}>
            <BackButton fallback={back} />
          </View>
        )}
        <View style={styles.centre}>
          <View style={styles.card}>
            <View style={styles.header}>
              {badge ?? (
                <View style={styles.logoTile} {...DECORATIVE}>
                  <LogoMark height={ACCOUNT.logoHeight} />
                </View>
              )}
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  page: {
    flexGrow: 1,
  },
  backRow: {
    width: '100%',
    maxWidth: ACCOUNT.cardMaxWidth,
    alignSelf: 'center',
    // Lines the arrow up with the card's edge.
    paddingLeft: ACCOUNT.pageMarginX / 2,
  },
  // Centres the card in the space left; once the card is taller, the page scrolls.
  centre: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    ...WHITE_CARD,
    width: '100%',
    maxWidth: ACCOUNT.cardMaxWidth,
    alignSelf: 'center',
    padding: ACCOUNT.cardPadding,
  },
  header: {
    alignItems: 'center',
    gap: ACCOUNT.headerGap,
  },
  logoTile: {
    width: ACCOUNT.logoTile,
    height: ACCOUNT.logoTile,
    borderRadius: ACCOUNT.logoTileRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.blushTile,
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
