import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, type TextStyle } from 'react-native';

type Props = {
  text: string;
  // Must set fontSize and lineHeight; letterSpacing is scaled too if present.
  style: TextStyle & { fontSize: number; lineHeight: number };
  // Smallest size the text may shrink to, as a fraction of its full size.
  minScale: number;
  // Called with the text's laid-out height.
  onTextHeight?: (height: number) => void;
  // Called with the height the text needs at `minScale`. A parent that can
  // grow (a page that scrolls) can make the area at least that tall, so the
  // text never has to scroll inside it.
  onMinScaleHeight?: (height: number) => void;
};

const STEP = 0.05;

/**
 * Scripture is never cut off. The text fills the space it is given from the
 * bottom up. If it is taller than that space, it shrinks in small steps down to
 * `minScale`; if it still does not fit, the area scrolls. With
 * onMinScaleHeight, an invisible copy at `minScale` reports the height needed,
 * so a parent can give that much room up front.
 */
export function ScriptureText({ text, style, minScale, onTextHeight, onMinScaleHeight }: Props) {
  const [viewport, setViewport] = useState(0);

  // Start again at full size whenever the text or the available room changes.
  const fitKey = `${viewport}|${text}`;
  const [fit, setFit] = useState({ key: fitKey, scale: 1 });
  const scale = fit.key === fitKey ? fit.scale : 1;

  // Each size is its own Text (keyed by `step`), so every step is measured on
  // mount and each measurement is tagged with the step it belongs to.
  const step = `${fitKey}|${scale}`;
  const [measured, setMeasured] = useState({ step: '', height: 0 });
  const textHeight = measured.height;
  const overflowing = viewport > 0 && textHeight > viewport + 0.5;

  // One shrink step at a time while the text, measured at its current size,
  // is too tall. Runs after the room changes too, not only the text.
  useEffect(() => {
    if (measured.step !== step || !overflowing || scale <= minScale) return;
    setFit({ key: fitKey, scale: Math.max(minScale, Math.round((scale - STEP) * 100) / 100) });
  }, [measured, step, overflowing, scale, minScale, fitKey]);

  const scaled: TextStyle = {
    fontSize: style.fontSize * scale,
    lineHeight: style.lineHeight * scale,
    letterSpacing: style.letterSpacing === undefined ? undefined : style.letterSpacing * scale,
  };

  const smallest: TextStyle = {
    fontSize: style.fontSize * minScale,
    lineHeight: style.lineHeight * minScale,
    letterSpacing: style.letterSpacing === undefined ? undefined : style.letterSpacing * minScale,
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
        key={step}
        style={[style, scaled]}
        onLayout={(e) => {
          const height = e.nativeEvent.layout.height;
          setMeasured({ step, height });
          onTextHeight?.(height);
        }}
      >
        {text}
      </Text>
      {onMinScaleHeight && (
        // Same text at `minScale`, laid out at the same width but invisible
        // and hidden from screen readers. Its size never changes with the
        // fitting above, so its height is a steady measure.
        <Text
          style={[style, smallest, styles.measure]}
          onLayout={(e) => onMinScaleHeight(Math.ceil(e.nativeEvent.layout.height))}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          {text}
        </Text>
      )}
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
  measure: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
  },
});
