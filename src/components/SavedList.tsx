import { Fragment, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/Icon';
import { SectionHeader } from '@/components/SectionHeader';
import { COLORS, RADIUS, SAVED_LIST, TYPE_ROLES } from '@/constants/theme';
import { savedPreview } from '@/content/saved';

export type SavedRow = {
  key: string;
  title: string;
  line: string;
  /** Cuts the line short (a long verse). Screen readers hear all of it. */
  maxLines?: number;
  onPress: () => void;
  /** Beside the row, its own button. A chevron without it. */
  action?: ReactNode;
};

type Props = {
  title: string;
  rows: SavedRow[];
  /** Shown when there are no rows. */
  empty?: string;
  style?: StyleProp<ViewStyle>;
};

/** Saved devotionals (Profile) and saved verses (Bible): newest first, the first few until "Show all". */
export function SavedList({ title, rows, empty, style }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { shown, action } = savedPreview(rows, expanded);
  return (
    <View style={style}>
      <SectionHeader
        title={title}
        actionLabel={action}
        actionAccessibilityLabel={action && `${action}, ${title}`}
        onAction={() => setExpanded((e) => !e)}
      />
      <View style={styles.list}>
        {rows.length === 0 && <Text style={styles.empty}>{empty}</Text>}
        {shown.map((row, i) => (
          <Fragment key={row.key}>
            {i > 0 && <View style={styles.divider} />}
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${row.title}, ${row.line}`}
                onPress={row.onPress}
                style={({ pressed }) => [styles.main, pressed && styles.pressed]}
              >
                <View style={styles.text}>
                  <Text style={styles.title}>{row.title}</Text>
                  <Text style={styles.line} numberOfLines={row.maxLines}>
                    {row.line}
                  </Text>
                </View>
                {!row.action && <Icon name="chevron" size={SAVED_LIST.chevronSize} color={COLORS.muted} />}
              </Pressable>
              {row.action}
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: SAVED_LIST.marginTop,
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  empty: {
    ...TYPE_ROLES.bodySmall,
    padding: SAVED_LIST.padding,
    color: COLORS.muted,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: SAVED_LIST.padding,
    backgroundColor: COLORS.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  main: {
    flex: 1,
    padding: SAVED_LIST.padding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SAVED_LIST.gap,
  },
  pressed: {
    backgroundColor: COLORS.raised,
  },
  text: {
    flex: 1,
    gap: SAVED_LIST.textGap,
  },
  title: {
    ...TYPE_ROLES.label,
    color: COLORS.text,
  },
  line: {
    ...TYPE_ROLES.bodySmall,
    color: COLORS.muted,
  },
});
