import { AccessibilityInfo, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/Icon';
import { COLORS, RADIUS, READER } from '@/constants/theme';
import { SAVED_ANNOUNCEMENT, saveLabel, UNSAVED_ANNOUNCEMENT } from '@/content/saved';
import type { useSavedVerses } from '@/hooks/useSaved';
import { verseReference, type SavedVerse } from '@/services/savedVerses';

type Props = {
  verse: Omit<SavedVerse, 'savedAt'>;
  saved: boolean;
  onChange: ReturnType<typeof useSavedVerses>['setSaved'];
  style?: StyleProp<ViewStyle>;
};

/** A verse's bookmark, in the reader and in Saved Verses: filled when saved. A tap saves or removes it. */
export function VerseBookmark({ verse, saved, onChange, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saveLabel(verseReference(verse), saved)}
      hitSlop={READER.bookmarkSlop}
      onPress={() => {
        onChange({ ...verse, savedAt: Date.now() }, !saved);
        AccessibilityInfo.announceForAccessibility(saved ? UNSAVED_ANNOUNCEMENT : SAVED_ANNOUNCEMENT);
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, style]}
    >
      <Icon
        name={saved ? 'bookmarkFilled' : 'bookmark'}
        size={READER.bookmarkIcon}
        color={saved ? COLORS.accent : COLORS.blush}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: READER.bookmarkSize,
    height: READER.bookmarkSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  pressed: {
    backgroundColor: COLORS.raised,
  },
});
