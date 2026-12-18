import type { Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type PressableInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';

import { Icon, type IconName } from '@/components/Icon';
import { tabBarBottomPadding, tabBarContentHeight, tabBarSpace } from '@/components/tabBarLayout';
import { VISIBLE_TABS } from '@/components/tabs';
import { COLORS, LARGE_TEXT, TAB_BAR, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

/**
 * Distance from the screen's bottom edge to the top of the bar. Tab screens add
 * their bottom gap to this, so their last item always clears the bar. It uses
 * the same rule as the bar itself, so the two always agree.
 */
export function useTabBarSpace(): number {
  const { fontScale } = useWindowDimensions();
  return tabBarSpace(useSafeAreaInsets().bottom, fontScale);
}

/**
 * The docked bar along the bottom of the five tab screens: an icon above each
 * label. The open tab has an accent icon and a white label; the others are
 * muted. Labels grow up to LARGE_TEXT.tabLabelMaxScale, and each tab keeps its
 * full name for screen readers.
 */
export function TabBar() {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const contentHeight = tabBarContentHeight(fontScale);
  const bottomPadding = tabBarBottomPadding(insets.bottom);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          height: contentHeight + bottomPadding,
          paddingBottom: bottomPadding,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      {VISIBLE_TABS.map((tab) => (
        <TabTrigger key={tab.name} name={tab.name} asChild>
          <TabButton label={tab.label} icon={tab.icon} />
        </TabTrigger>
      ))}
    </View>
  );
}

// expo-router still types the slot ref as the View class; React Native 0.88's
// strict API types it as the instance, so re-declare it.
type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & {
  ref?: Ref<PressableInstance>;
  label: string;
  icon: IconName;
};

function TabButton({ label, icon, isFocused, href: _href, ...pressable }: TabButtonProps) {
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={styles.tab}
    >
      <Icon name={icon} size={TAB_BAR.iconSize} color={isFocused ? COLORS.accent : COLORS.muted} />
      <Text
        style={[styles.label, isFocused && styles.labelActive]}
        numberOfLines={1}
        maxFontSizeMultiplier={LARGE_TEXT.tabLabelMaxScale}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: TAB_BAR.borderTopWidth,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.tabBar,
  },
  // Each tab is a full-height column, far over the 44pt minimum.
  tab: {
    flex: 1,
    minHeight: TAP_TARGET,
    paddingTop: TAB_BAR.paddingTop,
    paddingBottom: TAB_BAR.paddingBottom,
    alignItems: 'center',
    gap: TAB_BAR.labelGap,
  },
  label: {
    ...TYPE_ROLES.tab,
    color: COLORS.muted,
  },
  labelActive: {
    color: COLORS.text,
  },
});
