import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, type PressableInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';

import { Icon, type IconName } from '@/components/Icon';
import { COLORS, NAV_GLASS } from '@/constants/theme';

// From the design: a 72px pill, 24px from the screen sides and 36px from the
// bottom edge on every screen.
const BAR_HEIGHT = 72;
const BAR_SIDE_INSET = 24;
const BAR_BOTTOM_OFFSET = 36;
const BUTTON_SIZE = 49;

/** Bottom padding a tab screen needs so its content can scroll clear of the bar. */
export const TAB_BAR_SPACE = BAR_HEIGHT + BAR_BOTTOM_OFFSET;

const TABS: { name: string; label: string; icon: IconName; size: number }[] = [
  { name: 'index', label: 'Home', icon: 'flame', size: 23 },
  { name: 'bible', label: 'Bible', icon: 'book', size: 22 },
  { name: 'prayer', label: 'Prayer', icon: 'headphones', size: 22 },
  { name: 'journal', label: 'Journal', icon: 'journal', size: 22 },
  { name: 'profile', label: 'Profile', icon: 'person', size: 22 },
];

// Liquid Glass needs iOS 26+ and the runtime API (some iOS 26 betas lack it and
// crash). Users who turned on Reduce Transparency get the solid fallback too.
const glassSupported = isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

// Reduce Transparency is an iOS setting. React Native documents the query and
// its change event as iOS only, and React Native Web leaves the function out
// entirely, so feature-detect it. Where it is missing or fails, treat it as off.
function useReduceTransparency() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (typeof AccessibilityInfo.isReduceTransparencyEnabled !== 'function') return;

    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (active) setReduce(enabled);
      })
      .catch(() => {});

    let sub: { remove: () => void } | undefined;
    try {
      sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    } catch {
      // No change events on this platform; keep the value read above.
    }
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);
  return reduce;
}

/** The floating glass navigation bar shared by the five tab screens. */
export function GlassTabBar() {
  const insets = useSafeAreaInsets();
  const reduceTransparency = useReduceTransparency();
  const useGlass = glassSupported && !reduceTransparency;

  // The design's 36px offset is measured from the screen edge and already
  // clears the iPhone home indicator. Only phones with a taller bottom inset
  // push the bar up.
  const bottom = Math.max(BAR_BOTTOM_OFFSET, insets.bottom);

  const buttons: ReactNode = TABS.map((tab) => (
    <TabTrigger key={tab.name} name={tab.name} asChild>
      <TabButton label={tab.label} icon={tab.icon} iconSize={tab.size} />
    </TabTrigger>
  ));

  const position = { bottom, left: BAR_SIDE_INSET + insets.left, right: BAR_SIDE_INSET + insets.right };

  return useGlass ? (
    <GlassView
      glassEffectStyle="regular"
      colorScheme="dark"
      tintColor={NAV_GLASS.fill}
      style={[styles.bar, position]}
      accessibilityRole="tablist"
    >
      {buttons}
    </GlassView>
  ) : (
    <View style={[styles.bar, styles.fallback, position]} accessibilityRole="tablist">
      {buttons}
    </View>
  );
}

// expo-router still types the slot ref as the View class; React Native 0.88's
// strict API types it as the instance, so re-declare it.
type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & {
  ref?: Ref<PressableInstance>;
  label: string;
  icon: IconName;
  iconSize: number;
};

function TabButton({ label, icon, iconSize, isFocused, href: _href, ...pressable }: TabButtonProps) {
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={[styles.button, isFocused && styles.buttonActive]}
    >
      <Icon name={icon} size={iconSize} color={isFocused ? COLORS.onWhite : NAV_GLASS.inactiveIcon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    height: BAR_HEIGHT,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: 1,
    borderColor: NAV_GLASS.border,
  },
  fallback: {
    backgroundColor: NAV_GLASS.fill,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});
