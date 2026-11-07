import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import {
  COLORS,
  GLASS,
  ONBOARDING,
  PRAYER,
  SPACING,
  TYPE,
  WHITE_ALPHA,
} from '@/constants/theme';
import { LAST_SLIDE, nextSlide, pageLabel, previousSlide, SLIDES } from '@/content/onboarding';
import { useOnboarding } from '@/context/OnboardingContext';

// The native driver isn't available on web.
const NATIVE_DRIVER = Platform.OS !== 'web';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { completeOnboarding } = useOnboarding();
  const [index, setIndex] = useState(0);
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  // The slide last faded in, so the first slide (and a re-run effect) doesn't fade.
  const shown = useRef(0);

  const slide = SLIDES[index];
  const orbSize = height < ONBOARDING.smallScreenHeight ? ONBOARDING.orbSizeSmall : ONBOARDING.orbSize;

  // A short fade in for each new slide; none with Reduce Motion on.
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    AccessibilityInfo.announceForAccessibility(`${SLIDES[index].headline} ${pageLabel(index)}`);
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0);
    Animated.timing(opacity, {
      toValue: 1,
      duration: ONBOARDING.fadeMs,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [index, reduceMotion, opacity]);

  // Android back goes to the previous slide, and does nothing on the first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setIndex(previousSlide);
      return true;
    });
    return () => sub.remove();
  }, []);

  const onPress = () => (index === LAST_SLIDE ? completeOnboarding() : setIndex(nextSlide(index)));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + ONBOARDING.screenPaddingTop,
          paddingBottom: insets.bottom + ONBOARDING.bottomGap,
        },
      ]}
    >
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Icon name="flame" size={ONBOARDING.logoIconSize} color={COLORS.logoMark} />
        </View>
        <Text style={styles.brandText} accessibilityRole="header">
          Ladies Aflame
        </Text>
      </View>

      <Animated.View style={[styles.slide, { opacity }]}>
        <View style={[styles.orb, { width: orbSize, height: orbSize, borderRadius: orbSize / 2 }]}>
          <View style={[styles.orbRing, { borderRadius: orbSize / 2 }]} />
          <View style={[styles.orbInner, { borderRadius: orbSize / 2 }]}>
            <Icon
              name={slide.icon}
              size={Math.round(orbSize * ONBOARDING.orbIconRatio)}
              color={slide.icon === 'flame' ? COLORS.pink : WHITE_ALPHA.declaration}
            />
          </View>
        </View>
        <Text style={styles.headline} accessibilityRole="header">
          {slide.headline}
        </Text>
        <Text style={styles.body}>{slide.body}</Text>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.dots} accessible accessibilityLabel={pageLabel(index)}>
          {SLIDES.map((s, i) => (
            <View key={s.headline} style={[styles.dot, i === index && styles.dotCurrent]} />
          ))}
        </View>
        <Pressable accessibilityRole="button" style={styles.button} onPress={onPress}>
          <Text style={styles.buttonText}>{slide.button}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/** Follows the system Reduce Motion setting. */
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => active && setReduce(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Fills the screen when the text fits, and scrolls when it doesn't.
  content: {
    flexGrow: 1,
    paddingHorizontal: SPACING.screenX,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ONBOARDING.brandGap,
  },
  logo: {
    width: ONBOARDING.logoSize,
    height: ONBOARDING.logoSize,
    borderRadius: ONBOARDING.logoRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pink,
  },
  brandText: {
    ...TYPE.brand,
    color: COLORS.text,
  },
  slide: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: ONBOARDING.contentPaddingY,
  },
  // The Prayer orb, without the blur.
  orb: {
    padding: PRAYER.orbPadding,
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: WHITE_ALPHA.orbFill,
    boxShadow: PRAYER.orbShadow,
  },
  orbRing: {
    position: 'absolute',
    top: PRAYER.orbRingInset,
    right: PRAYER.orbRingInset,
    bottom: PRAYER.orbRingInset,
    left: PRAYER.orbRingInset,
    borderWidth: 1,
    borderColor: WHITE_ALPHA.orbRing,
  },
  orbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: WHITE_ALPHA.orbRing,
    backgroundColor: WHITE_ALPHA.orbInnerFill,
  },
  headline: {
    ...TYPE.onboardingHeadline,
    marginTop: ONBOARDING.headlineMarginTop,
    color: COLORS.text,
    textAlign: 'center',
  },
  body: {
    ...TYPE.onboardingBody,
    marginTop: ONBOARDING.bodyMarginTop,
    color: COLORS.muted,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'stretch',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: ONBOARDING.dotGap,
  },
  dot: {
    width: ONBOARDING.dotSize,
    height: ONBOARDING.dotSize,
    borderRadius: ONBOARDING.dotSize / 2,
    backgroundColor: COLORS.border,
  },
  dotCurrent: {
    backgroundColor: COLORS.white,
  },
  button: {
    height: ONBOARDING.buttonHeight,
    marginTop: ONBOARDING.buttonMarginTop,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ONBOARDING.buttonHeight / 2,
    backgroundColor: COLORS.white,
  },
  buttonText: {
    ...TYPE.onboardingButton,
    color: COLORS.onWhite,
  },
});
