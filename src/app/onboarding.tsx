import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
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
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CurvedEdge } from '@/components/CurvedEdge';
import { DECORATIVE_SVG, svgId } from '@/components/decorative';
import { FlameTakeover, flameClock, resetFlameClock } from '@/components/FlameTakeover';
import { ImageSlot } from '@/components/ImageSlot';
import { PageDots } from '@/components/PageDots';
import { PillButton } from '@/components/PillButton';
import { Reveal } from '@/components/Reveal';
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
  DOTS_GLIDE_MS,
  exitMs,
  fitSlideImage,
  FLAME_REVEAL,
  NEXT_LABEL,
  nextStep,
  photoBreathing,
  previousStep,
  REDUCED_FADE_MS,
  revealMode,
  revealTimings,
  SLIDE_REVEAL,
  SLIDES,
  slideImageHeight,
  stepAnnouncement,
  STEPS,
  type FlameStep,
  type RevealMode,
  type SlideStep,
} from '@/content/onboarding';
import { useOnboarding } from '@/context/OnboardingContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useScreenReader } from '@/hooks/useScreenReader';

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  // The slide shown before this one, for the dots' glide.
  const [from, setFrom] = useState<number | null>(null);
  const reduceMotion = useReduceMotion();
  const screenReader = useScreenReader();
  const mode = revealMode({ reduceMotion, screenReader, web: Platform.OS === 'web' });
  // The whole step's opacity: it fades out before the next step unfolds.
  const content = useSharedValue(1);
  // Where Next or back is taking us: ahead of `index` while the step fades out.
  const target = useRef(0);
  const current = useRef(0);
  current.current = index;
  // The step last announced, so the first one (and a re-run effect) isn't.
  const announced = useRef(0);
  const step = STEPS[index];

  // Each step change is announced, as before. The new step's parts start
  // hidden and unfold themselves, so the step itself is shown again at once.
  useEffect(() => {
    cancelAnimation(content);
    content.value = 1;
    if (announced.current === index) return;
    announced.current = index;
    AccessibilityInfo.announceForAccessibility(stepAnnouncement(index));
  }, [index, content]);

  const commit = useCallback(() => {
    setFrom(current.current);
    setIndex(target.current);
  }, []);

  // Next or back: the step fades out quickly, then the next one unfolds. A
  // tap while it fades just moves the target on: nothing waits for the motion.
  const go = useCallback(
    (to: number) => {
      if (to === target.current) return;
      target.current = to;
      const ms = exitMs(mode);
      if (ms === 0) {
        commit();
        return;
      }
      cancelAnimation(content);
      content.value = withTiming(
        0,
        // A fade, so it runs with Reduce Motion too (Reanimated would skip it).
        { duration: Math.max(1, ms * content.value), easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never },
        (finished) => {
          if (finished) scheduleOnRN(commit);
        }
      );
    },
    [mode, content, commit]
  );

  // Android back goes to the previous step, and does nothing on the first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      go(previousStep(target.current));
      return true;
    });
    return () => sub.remove();
  }, [go]);

  const contentStyle = useAnimatedStyle(() => ({ opacity: content.value }));
  // The pill glides only between slides, and only with the full reveal.
  const dotsFrom = mode === 'full' && from !== null && from < SLIDES.length ? from : undefined;

  return (
    <View style={styles.screen}>
      <Reanimated.View style={[styles.screen, contentStyle]}>
        {step.kind === 'slide' ? (
          // Keyed, so each slide measures its own text afresh and unfolds anew.
          <Slide
            key={step.id}
            step={step}
            index={index}
            mode={mode}
            dotsFrom={dotsFrom}
            onNext={() => go(nextStep(target.current))}
          />
        ) : (
          <LightYourFlame step={step} />
        )}
      </Reanimated.View>
    </View>
  );
}

/**
 * The photo's reveal: it fades in while settling from a slight zoom, then
 * breathes very slowly while the slide is shown. With Reduce Motion it only
 * fades; with a screen reader it is there at once.
 */
function usePhotoReveal(mode: RevealMode) {
  const opacity = useSharedValue(mode === 'none' ? 1 : 0);
  const scale = useSharedValue(mode === 'full' ? SLIDE_REVEAL.photo.zoomFrom : 1);
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      if (mode === 'none') return;
      const t = revealTimings(SLIDE_REVEAL, mode).photo;
      const ease = { duration: t.durationMs, easing: Easing.out(Easing.cubic) };
      // The fade runs with Reduce Motion too; the zoom and breathing don't.
      opacity.value = withDelay(t.delayMs, withTiming(1, { ...ease, reduceMotion: ReduceMotion.Never }));
      const breathing = photoBreathing(mode);
      if (breathing) {
        const half = { duration: breathing.periodMs / 2, easing: Easing.inOut(Easing.sin) };
        scale.value = withSequence(
          withDelay(t.delayMs, withTiming(1, ease)),
          withRepeat(withSequence(withTiming(breathing.scale, half), withTiming(1, half)), -1)
        );
      }
      return;
    }
    // Reduce Motion or a screen reader turned on: stop moving, finish the fade.
    if (mode === 'full') return;
    cancelAnimation(scale);
    scale.value = 1;
    if (opacity.value < 1) {
      cancelAnimation(opacity);
      opacity.value =
        mode === 'none' ? 1 : withTiming(1, { duration: REDUCED_FADE_MS, reduceMotion: ReduceMotion.Never });
    }
  }, [mode, opacity, scale]);

  useEffect(
    () => () => {
      cancelAnimation(opacity);
      cancelAnimation(scale);
    },
    [opacity, scale]
  );

  return useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
}

/* ---------- The three slides ---------- */

type SlideProps = {
  step: SlideStep;
  index: number;
  mode: RevealMode;
  /** The slide before, for the dots' glide (only with the full reveal). */
  dotsFrom?: number;
  onNext: () => void;
};

function Slide({ step, index, mode, dotsFrom, onNext }: SlideProps) {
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

  const photoStyle = usePhotoReveal(mode);

  const image = (
    <View style={[styles.photoBox, { height: imageHeight }]}>
      {/* The zoom and breathing stay inside the photo's own area. */}
      <Reanimated.View style={[StyleSheet.absoluteFill, photoStyle]}>
        <ImageSlot slot={step.image} style={StyleSheet.absoluteFill} />
      </Reanimated.View>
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
          <Reveal timing={SLIDE_REVEAL.heading} mode={mode}>
            <Text style={styles.heading} accessibilityRole="header">
              {step.heading}
            </Text>
          </Reveal>
          <Reveal timing={SLIDE_REVEAL.body} mode={mode}>
            <Text style={styles.body}>{step.body}</Text>
          </Reveal>
        </View>
        {!top && (
          <>
            <View style={styles.grow} />
            {image}
          </>
        )}
      </ScrollView>
      <Reveal
        timing={SLIDE_REVEAL.footer}
        mode={mode}
        style={[styles.footer, { paddingBottom: insets.bottom + SPACE.lg }]}
      >
        <PageDots
          count={SLIDES.length}
          index={index}
          fromIndex={dotsFrom}
          glideDelayMs={SLIDE_REVEAL.footer.delayMs}
          glideMs={DOTS_GLIDE_MS}
        />
        <RoundArrowButton accessibilityLabel={NEXT_LABEL} onPress={onNext} />
      </Reveal>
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
  const reveal = revealMode({ reduceMotion, screenReader, web: Platform.OS === 'web' });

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
        <Reveal timing={FLAME_REVEAL.ember} mode={reveal} style={styles.emberReveal}>
          <Reanimated.View
            ref={emberBox}
            collapsable={false}
            onLayout={measureEmber}
            style={[styles.ember, emberStyle]}
          >
            <ImageSlot slot="flame-intro" style={StyleSheet.absoluteFill} />
          </Reanimated.View>
        </Reveal>
        <Reveal timing={FLAME_REVEAL.heading} mode={reveal}>
          <Text style={[styles.heading, styles.center]} accessibilityRole="header">
            {step.heading}
          </Text>
        </Reveal>
        <Reveal timing={FLAME_REVEAL.body} mode={reveal}>
          <Text style={[styles.body, styles.center]}>{step.body}</Text>
        </Reveal>
        <Reveal timing={FLAME_REVEAL.button} mode={reveal} style={styles.flameButtonGroup}>
          <View ref={buttonBox} collapsable={false} onLayout={measure}>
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
        </Reveal>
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
  // The button and its hint, revealed together; the screen's gap between them.
  flameButtonGroup: {
    marginTop: SPACE.xl,
    gap: SPACE.md,
  },
  emberReveal: {
    alignSelf: 'center',
  },
  // The photo's area clips its slow zoom.
  photoBox: {
    overflow: 'hidden',
  },
  hint: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
});
