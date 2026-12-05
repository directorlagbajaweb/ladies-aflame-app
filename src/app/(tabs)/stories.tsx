import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlowHero } from '@/components/GlowHero';
import { useTabBarSpace } from '@/components/TabBar';
import { COLORS, SPACE, TYPE_ROLES } from '@/constants/theme';

// A placeholder until the stories themselves arrive with the Supabase step.
// The text sits below the glow, on the dark base, never on the glow itself.
export default function StoriesScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: tabBarSpace + SPACE.xl }}
    >
      <GlowHero image="stories-hero" style={{ paddingTop: insets.top }} />
      <View style={styles.text}>
        <Text style={styles.title} accessibilityRole="header">
          Bible stories
        </Text>
        <Text style={styles.body}>New Bible stories every Monday, Thursday and Saturday.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  text: {
    paddingHorizontal: SPACE.screen,
    gap: SPACE.sm,
  },
  title: {
    ...TYPE_ROLES.h1,
    color: COLORS.text,
  },
  body: {
    ...TYPE_ROLES.body,
    color: COLORS.textSoft,
  },
});
