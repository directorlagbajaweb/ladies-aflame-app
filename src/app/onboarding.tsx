import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CurvedEdge } from '@/components/CurvedEdge';
import { DECORATIVE_SVG, svgId } from '@/components/decorative';
import { FlameTakeover, flameClock, resetFlameClock } from '@/components/FlameTakeover';
import { ImageSlot } from '@/components/ImageSlot';
import { PageDots } from '@/components/PageDots';
import { PillButton } from '@/components/PillButton';
import { RoundArrowButton } from '@/components/RoundArrowButton';
import { COLORS, FLAME, ONBOARDING, SPACE, TYPE_ROLES } from '@/constants/theme';
import {
  emberFlicker,
  emberScale,
  FLAME_BUTTON_LABEL,
  flameHint,
  flameMode,
  remainingHoldMs,
} from '@/content/flame';
import {
  fitSlideImage,
  NEXT_LABEL,
  nextStep,
  previousStep,
  SLIDES,
  slideImageHeight,
  stepAnnouncement,
  STEPS,
  type FlameStep,
  type SlideStep,
} from '@/content/onboarding';
import { useOnboarding } from '@/context/OnboardingContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useScreenReader } from '@/hooks/useScreenReader';

// The native driver isn't available on web.
const NATIVE_DRIVER = Platform.OS !== 'web';

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  // The step last faded in, so the first one (and a re-run effect) doesn't fade.
  const shown = useRef(0);
  const step = STEPS[index];

  // Each step change is announced, then fades in; instantly with Reduce Motion.
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    AccessibilityInfo.announceForAccessibility(stepAnnouncement(index));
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

  // Android back goes to the previous step, and does nothing on the first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setIndex(previousStep);
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.screen, { opacity }]}>
        {step.kind === 'slide' ? (
          // Keyed, so each slide measures its own text afresh.
          <Slide key={step.id} step={step} index={index} onNext={() => setIndex(nextStep(index))} />
        ) : (
          <LightYourFlame step={step} />
        )}
      </Animated.View>
    </View>
  );
}

/* ---------- The three slides ---------- */

function Slide({ step, index, onNext }: { step: SlideStep; index: number; onNext: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const top = step.layout === 'imageTop';
  // The image shortens so the slide fits without scrolling where it can.
  const [areaHeight, setAreaHeight] = useState(0);
  const [textHeight, setTextHeight] = useState(0);
  const imageHeight = fitSlideImage(
    slideImageHeight(height, fontScale),
    areaHeight,
    textHeight + (top ? 0 : ONBOARDING.imageGapMin)
  );

  const image = (
    <View style={{ height: imageHeight }}>
      <ImageSlot slot={step.image} style={StyleSheet.absoluteFill} />
      <CurvedEdge edge={top ? 'bottom' : 'top'} width={width} height={imageHeight} />
      {/* At the bottom, the image fades into the base above the dots. */}
      {!top && <BottomFade width={width} height={imageHeight} />}
    </View>
  );

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.slideContent}
        alwaysBounceVertical={false}
        onLayout={(e) => setAreaHeight(e.nativeEvent.layout.height)}
      >
        {top && image}
        <View
          style={[styles.text, { paddingTop: top ? SPACE.lg : insets.top + ONBOARDING.textTop }]}
          onLayout={(e) => setTextHeight(e.nativeEvent.layout.height)}
        >
          <Text style={styles.heading} accessibilityRole="header">
            {step.heading}
          </Text>
          <Text style={styles.body}>{step.body}</Text>
        </View>
        {!top && (
          <>
            <View style={styles.grow} />
            {image}
          </>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACE.lg }]}>
        <PageDots count={SLIDES.length} index={index} />
        <RoundArrowButton accessibilityLabel={NEXT_LABEL} onPress={onNext} />
      </View>
    </>
  );
}

/** The base colour rising over the bottom of slide 2's image. Decorative. */
function BottomFade({ width, height }: { width: number; height: number }) {
  const id = svgId(useId(), 'slide-fade');
  const fade = Math.round(height * ONBOARDING.imageFadeShare);
  return (
    <Svg
      width={width}
      height={fade}
      style={[styles.fade, { height: fade }]}
      pointerEvents="none"
      {...DECORATIVE_SVG}
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLORS.background} stopOpacity={0} />
          <Stop offset="1" stopColor={COLORS.background} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={fade} fill={`url(#${id})`} />
    </Svg>
  );
}

/* ---------- Light your flame ---------- */

function LightYourFlame({ step }: { step: FlameStep }) {
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useOnboarding();
  const reduceMotion = useReduceMotion();
  const screenReader = useScreenReader();
  const mode = flameMode({ reduceMotion, screenReader, web: Platform.OS === 'web' });
  const hint = flameHint(mode, screenReader);

  const progress = useSharedValue(0);
  // The button's centre: where the tap version's glow starts.
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);
  // The flame image's centre: where the hold version's light starts.
  const emberX = useSharedValue(0);
  const emberY = useSharedValue(0);
  const buttonBox = useRef<ViewInstance>(null);
  const emberBox = useRef<ViewInstance>(null);
  const haptics = useRef<ReturnType<typeof setInterval> | null>(null);
  // Set once the light is full or the button was tapped: nothing more happens.
  const done = useRef(false);
  const [holding, setHolding] = useState(false);

  // A new onboarding run starts the light's clock again from 0.
  useEffect(() => resetFlameClock(), []);

  const stopHaptics = useCallback(() => {
    if (haptics.current) clearInterval(haptics.current);
    haptics.current = null;
  }, []);

  // Leaving the step (Android back) or the screen: no light, no pulses.
  useEffect(
    () => () => {
      stopHaptics();
      cancelAnimation(progress);
    },
    [stopHaptics, progress]
  );
  useEffect(() => {
    if (mode === 'tap') {
      stopHaptics();
      cancelAnimation(progress);
      progress.value = 0;
    }
  }, [mode, stopHaptics, progress]);

  // Where the tap version's glow starts: the button's centre in the window.
  const measure = useCallback(() => {
    buttonBox.current?.measureInWindow((x, y, w, h) => {
      originX.value = x + w / 2;
      originY.value = y + h / 2;
    });
  }, [originX, originY]);

  // Where the candle light starts: the flame image's centre in the window.
  const measureEmber = useCallback(() => {
    emberBox.current?.measureInWindow((x, y, w, h) => {
      emberX.value = x + w / 2;
      emberY.value = y + h / 2;
    });
  }, [emberX, emberY]);

  // Holding, the flame grows and flickers gently (at most 2 Hz). Still at rest.
  const emberStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const s = emberScale(p);
    return { transform: [{ scale: s }, { scaleY: 1 + emberFlicker(p, flameClock.value) }] };
  });

  const finish = useCallback(
    (how: 'hold' | 'tap') => {
      if (done.current) return;
      done.current = true;
      stopHaptics();
      if (how === 'hold') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const hold = how === 'hold';
      completeOnboarding({
        mode: how,
        originX: hold ? emberX.value : originX.value,
        originY: hold ? emberY.value : originY.value,
      });
    },
    [completeOnboarding, originX, originY, emberX, emberY, stopHaptics]
  );

  const onFull = useCallback(() => finish('hold'), [finish]);

  const onPressIn = () => {
    if (mode !== 'hold' || done.current) return;
    measureEmber();
    setHolding(true);
    const pulse = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    pulse();
    stopHaptics();
    haptics.current = setInterval(pulse, FLAME.hapticEveryMs);
    progress.value = withTiming(
      1,
      { duration: remainingHoldMs(progress.value), easing: Easing.linear },
      (finished) => {
        if (finished) scheduleOnRN(onFull);
      }
    );
  };

  const onPressOut = () => {
    if (mode !== 'hold' || done.current) return;
    setHolding(false);
    stopHaptics();
    // Released early: the light recedes to the small flame, and nothing completes.
    progress.value = withTiming(0, { duration: FLAME.dieBackMs, easing: Easing.out(Easing.quad) });
  };

  const onPress = () => {
    if (mode === 'tap') finish('tap');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.flameContent,
          { paddingTop: insets.top + SPACE.xl, paddingBottom: insets.bottom + SPACE.xl },
        ]}
        alwaysBounceVertical={false}
        // A moving finger must not turn a hold into a scroll.
        scrollEnabled={!holding}
      >
        <Reanimated.View
          ref={emberBox}
          collapsable={false}
          onLayout={measureEmber}
          style={[styles.ember, emberStyle]}
        >
          <ImageSlot slot="flame-intro" style={StyleSheet.absoluteFill} />
        </Reanimated.View>
        <Text style={[styles.heading, styles.center]} accessibilityRole="header">
          {step.heading}
        </Text>
        <Text style={[styles.body, styles.center]}>{step.body}</Text>
        <View ref={buttonBox} collapsable={false} onLayout={measure} style={styles.flameButton}>
          <PillButton
            label={FLAME_BUTTON_LABEL}
            accessibilityLabel={FLAME_BUTTON_LABEL}
            accessibilityHint={hint.accessibilityHint}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            onPress={onPress}
          />
        </View>
        <Text style={[styles.hint, styles.center]} importantForAccessibility="no" accessibilityElementsHidden>
          {hint.text}
        </Text>
      </ScrollView>
      {mode === 'hold' && <FlameTakeover progress={progress} originX={emberX} originY={emberY} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Fills the screen when the text fits, and scrolls when it doesn't.
  slideContent: {
    flexGrow: 1,
  },
  grow: {
    flexGrow: 1,
    minHeight: ONBOARDING.imageGapMin,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  text: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.md,
    paddingBottom: SPACE.lg,
  },
  heading: {
    ...TYPE_ROLES.display,
    color: COLORS.text,
  },
  body: {
    ...TYPE_ROLES.body,
    color: COLORS.muted,
  },
  center: {
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.screen,
    paddingTop: SPACE.lg,
    backgroundColor: COLORS.background,
  },
  flameContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACE.screen,
    gap: SPACE.md,
  },
  ember: {
    alignSelf: 'center',
    width: ONBOARDING.emberSize,
    height: ONBOARDING.emberSize,
    // The flame's middle: it grows and flickers from here.
    transformOrigin: '50% 60%',
  },
  flameButton: {
    marginTop: SPACE.xl,
  },
  hint: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
});
