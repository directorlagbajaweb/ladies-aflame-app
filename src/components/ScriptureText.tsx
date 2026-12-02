import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';

type Props = {
  text: string;
  // Must set fontSize and lineHeight; letterSpacing is scaled too if present.
  style: TextStyle & { fontSize: number; lineHeight: number };
  // Smallest size the text may shrink to, as a fraction of its full size.
  minScale: number;
  // Shown directly above the text, at its own size: it never shrinks, but it
  // takes up room, so the text shrinks to fit below it.
  header?: ReactNode;
  // Called with the laid-out height of the header and text together.
  onTextHeight?: (height: number) => void;
  // Called with the height the header and text need at `minScale`. A parent
  // that can grow (a page that scrolls) can make the area at least that tall,
  // so the text never has to scroll inside it.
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
export function ScriptureText({
  text,
  style,
  minScale,
  header,
  onTextHeight,
  onMinScaleHeight,
}: Props) {
  const [viewport, setViewport] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const room = viewport - headerHeight;

  // Start again at full size whenever the text or the available room changes.
  const fitKey = `${room}|${text}`;
  const [fit, setFit] = useState({ key: fitKey, scale: 1 });
  const scale = fit.key === fitKey ? fit.scale : 1;

  // Each size is its own Text (keyed by `step`), so every step is measured on
  // mount and each measurement is tagged with the step it belongs to.
  const step = `${fitKey}|${scale}`;
  const [measured, setMeasured] = useState({ step: '', height: 0 });
  const textHeight = measured.height;
  const overflowing = viewport > 0 && textHeight > room + 0.5;

  // The heights reported to the parent include the header.
  const [minScaleTextHeight, setMinScaleTextHeight] = useState(0);
  useEffect(() => {
    if (textHeight > 0) onTextHeight?.(textHeight + headerHeight);
  }, [textHeight, headerHeight, onTextHeight]);
  useEffect(() => {
    if (minScaleTextHeight > 0) onMinScaleHeight?.(Math.ceil(minScaleTextHeight + headerHeight));
  }, [minScaleTextHeight, headerHeight, onMinScaleHeight]);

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
      {header !== undefined && (
        <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>{header}</View>
      )}
      <Text
        key={step}
        style={[style, scaled]}
        onLayout={(e) => setMeasured({ step, height: e.nativeEvent.layout.height })}
      >
        {text}
      </Text>
      {onMinScaleHeight && (
        // Same text at `minScale`, laid out at the same width but invisible
        // and hidden from screen readers. Its size never changes with the
        // fitting above, so its height is a steady measure.
        <Text
          style={[style, smallest, styles.measure]}
          onLayout={(e) => setMinScaleTextHeight(e.nativeEvent.layout.height)}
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
