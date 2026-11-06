import { useState } from 'react';
import { ScrollView, StyleSheet, Text, type TextStyle } from 'react-native';

type Props = {
  text: string;
  // Must set fontSize and lineHeight; letterSpacing is scaled too if present.
  style: TextStyle & { fontSize: number; lineHeight: number };
  // Smallest size the text may shrink to, as a fraction of its full size.
  minScale: number;
};

const STEP = 0.05;

/**
 * Scripture is never cut off. The text fills the space it is given from the
 * bottom up. If it is taller than that space, it shrinks in small steps down to
 * `minScale`; if it still does not fit, the area scrolls.
 */
export function ScriptureText({ text, style, minScale }: Props) {
  const [viewport, setViewport] = useState(0);
  const [textHeight, setTextHeight] = useState(0);

  // Start again at full size whenever the text or the available room changes.
  const fitKey = `${viewport}|${text}`;
  const [fit, setFit] = useState({ key: fitKey, scale: 1 });
  const scale = fit.key === fitKey ? fit.scale : 1;

  const overflowing = viewport > 0 && textHeight > viewport + 0.5;

  const scaled: TextStyle = {
    fontSize: style.fontSize * scale,
    lineHeight: style.lineHeight * scale,
    letterSpacing: style.letterSpacing === undefined ? undefined : style.letterSpacing * scale,
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      scrollEnabled={overflowing}
      showsVerticalScrollIndicator={overflowing}
      onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
    >
      <Text
        style={[style, scaled]}
        onLayout={(e) => {
          const height = e.nativeEvent.layout.height;
          setTextHeight(height);
          if (viewport > 0 && height > viewport + 0.5 && scale > minScale) {
            const next = Math.max(minScale, Math.round((scale - STEP) * 100) / 100);
            setFit({ key: fitKey, scale: next });
          }
        }}
      >
        {text}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
});
