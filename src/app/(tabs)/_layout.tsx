import { StyleSheet } from 'react-native';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import { GlassTabBar } from '@/components/GlassTabBar';
import { COLORS } from '@/constants/theme';

// Headless tabs from expo-router/ui. The hidden TabList only declares the five
// routes; GlassTabBar is the visible bar, floating over the screens. It lives
// here, so it never shows on onboarding.
export default function TabsLayout() {
  return (
    <Tabs style={styles.container}>
      <TabSlot style={styles.slot} />
      <GlassTabBar />
      <TabList style={styles.hidden}>
        <TabTrigger name="index" href="/" />
        <TabTrigger name="bible" href="/bible" />
        <TabTrigger name="prayer" href="/prayer" />
        <TabTrigger name="journal" href="/journal" />
        <TabTrigger name="profile" href="/profile" />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // TabSlot's own container may grow past the screen (flexShrink 0). On web
  // that made every tab screen as tall as its content, so nothing scrolled.
  // Keep it exactly the screen's size, so each screen's ScrollView scrolls.
  slot: {
    flexShrink: 1,
    flexBasis: 0,
  },
  hidden: {
    display: 'none',
  },
});
