import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, ICON_NAMES } from '@/components/Icon';
import { COLORS, FONT_FAMILY, RADIUS, SPACING, TYPE } from '@/constants/theme';

// TEMP: icon check grid. Remove in step 4 when the five-tab shell replaces this screen.
const SWATCHES = [COLORS.text, COLORS.pink, COLORS.gold];

export default function HomePlaceholder() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Ladies Aflame</Text>
        <Text style={styles.subtitle}>TEMP icon check · {ICON_NAMES.length} icons</Text>
        <View style={styles.grid}>
          {ICON_NAMES.map((name, i) => (
            <View key={name} style={styles.cell}>
              <Icon name={name} size={28} color={SWATCHES[i % SWATCHES.length]} />
              <Text style={styles.label}>{name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACING.screenX,
    paddingVertical: 16,
  },
  title: {
    ...TYPE.title,
    color: COLORS.text,
  },
  subtitle: {
    fontFamily: FONT_FAMILY,
    marginTop: 4,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.muted,
  },
  grid: {
    marginTop: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cell: {
    width: '30%',
    flexGrow: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: RADIUS.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  label: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
});
