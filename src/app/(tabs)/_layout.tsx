import { StyleSheet } from 'react-native';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import { COLORS } from '@/constants/theme';

// Headless tabs from expo-router/ui. The hidden TabList only declares the five
// routes; the visible bar is drawn separately.
export default function TabsLayout() {
  return (
    <Tabs style={styles.container}>
      <TabSlot />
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
  hidden: {
    display: 'none',
  },
});
