import { useEffect, useId, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { DECORATIVE, DECORATIVE_SVG, svgId } from '@/components/decorative';
import { WhiteCard } from '@/components/WhiteCard';
import { COLORS, RADIUS, READ_MORE, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import {
  collapsedHeight,
  isClipped,
  readMoreLabel,
  readMoreMaxHeight,
  readMoreState,
} from '@/utils/readMore';

type Props = {
  paragraphs: string[];
  /** Space between paragraphs (never blank lines). */
  paragraphGap: number;
};

/**
 * Paragraphs in a white card. Long text shows its first READ_MORE_LINES lines,
 * fading into the card's white, with a "Read more" button that shows it all
 * and becomes "Show less". Text that fits shows in full with no button. The
 * collapsed height grows with the text size. Screen readers always get the
 * full text: while part is hidden, the text area is one element labelled
 * with all of it. Reduce Motion: the height switches with no animation.
 */
export function ReadMoreText({ paragraphs, paragraphGap }: Props) {
  const { fontScale } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const lineHeight = TYPE_ROLES.body.lineHeight * fontScale;
  const collapsed = collapsedHeight(TYPE_ROLES.body.lineHeight, fontScale);

  const [fullHeight, setFullHeight] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const state = readMoreState(fullHeight, collapsed, expanded);
  const target = readMoreMaxHeight(state, fullHeight, collapsed);
  const clipped = isClipped(state);

  const maxHeight = useSharedValue(collapsed);
  // Only a tap animates; a change of text size or width just jumps.
  const animateNext = useRef(false);
  useEffect(() => {
    if (target === undefined) return;
    if (animateNext.current && !reduceMotion) {
      maxHeight.value = withTiming(target, {
        duration: READ_MORE.expandMs,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      cancelAnimation(maxHeight);
      maxHeight.value = target;
    }
    animateNext.current = false;
  }, [target, reduceMotion, maxHeight]);
  const clipStyle = useAnimatedStyle(() => ({ maxHeight: maxHeight.value }));

  // The text's own height, unaffected by the limit on its parent.
  const onLayout = (e: LayoutChangeEvent) => {
    const height = Math.ceil(e.nativeEvent.layout.height);
    setFullHeight((h) => (h === height ? h : height));
  };

  const fadeId = svgId(useId(), 'read-more-fade');
  const fadeHeight = Math.round(lineHeight * READ_MORE.fadeLines);

  return (
    <WhiteCard style={styles.card}>
      <Animated.View
        style={[styles.clip, state !== 'fits' && clipStyle]}
        accessible={clipped}
        accessibilityLabel={clipped ? paragraphs.join('\n\n') : undefined}
      >
        <View style={{ gap: paragraphGap }} onLayout={onLayout}>
          {paragraphs.map((text, i) => (
            <Text key={i} selectable style={styles.paragraph}>
              {text}
            </Text>
          ))}
        </View>
        {state === 'collapsed' && (
          <View style={[styles.fade, { height: fadeHeight }]} pointerEvents="none" {...DECORATIVE}>
            <Svg width="100%" height={fadeHeight} {...DECORATIVE_SVG}>
              <Defs>
                <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset={0} stopColor={COLORS.white} stopOpacity={0} />
                  <Stop offset={1} stopColor={COLORS.white} stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height={fadeHeight} fill={`url(#${fadeId})`} />
            </Svg>
          </View>
        )}
      </Animated.View>

      {(state === 'collapsed' || state === 'expanded') && (
        <Pressable
          accessibilityRole="button"
          // Screen readers add "expanded" or "collapsed" to the button's name.
          aria-expanded={expanded}
          onPress={() => {
            animateNext.current = true;
            setExpanded((e) => !e);
          }}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{readMoreLabel(expanded)}</Text>
        </Pressable>
      )}
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: READ_MORE.cardPadding,
  },
  clip: {
    overflow: 'hidden',
  },
  paragraph: {
    ...TYPE_ROLES.body,
    color: COLORS.ink,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  // A text button, lined up with the paragraphs; its tap area is at least 44pt.
  button: {
    minHeight: TAP_TARGET,
    minWidth: TAP_TARGET,
    marginTop: READ_MORE.buttonMarginTop,
    marginLeft: -READ_MORE.buttonPaddingX,
    paddingHorizontal: READ_MORE.buttonPaddingX,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  buttonPressed: {
    backgroundColor: COLORS.whitePressed,
  },
  buttonText: {
    ...TYPE_ROLES.label,
    color: COLORS.accentOnLight,
  },
});
