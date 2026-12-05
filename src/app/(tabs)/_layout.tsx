import { StyleSheet } from 'react-native';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import { TabBar } from '@/components/TabBar';
import { TABS } from '@/components/tabs';
import { COLORS } from '@/constants/theme';

// Headless tabs from expo-router/ui. The hidden TabList only declares the five
// routes (src/components/tabs.ts); TabBar is the visible bar, docked along the
// bottom over the screens. It lives here, so it never shows on onboarding.
export default function TabsLayout() {
  return (
    <Tabs style={styles.container}>
      <TabSlot style={styles.slot} />
      <TabBar />
      <TabList style={styles.hidden}>
        {TABS.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
        ))}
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
