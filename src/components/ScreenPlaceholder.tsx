import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPE } from '@/constants/theme';

// Placeholder for a tab screen: dark background and its title only.
// Each tab gets its real layout in a later step.
export function ScreenPlaceholder({ title }: { title: string }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 14 }]}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.screenX,
    backgroundColor: COLORS.background,
  },
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
});
