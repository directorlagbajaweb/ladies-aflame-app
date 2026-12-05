import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { passageSegments } from '@/content/stories/text';

/** A story passage: KJV quotes (in *asterisks* in the data) in italics. */
export function PassageText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {passageSegments(text).map((s, i) =>
        s.italic ? (
          <Text key={i} style={styles.italic}>
            {s.text}
          </Text>
        ) : (
          s.text
        )
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  italic: {
    fontStyle: 'italic',
  },
});
