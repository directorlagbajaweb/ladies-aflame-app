import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BUTTON,
  COLORS,
  GLASS,
  RADIUS,
  REMINDERS,
  SPACING,
  TYPE,
} from '@/constants/theme';
import {
  HOURS_12,
  MINUTES,
  padMinute,
  PERIODS,
  to12Hour,
  to24Hour,
  type Period,
} from '@/services/reminder';

type Props = {
  visible: boolean;
  hour: number;
  minute: number;
  onDone: (hour: number, minute: number) => void;
  onCancel: () => void;
};

/**
 * Bottom sheet with hour, minute and AM/PM columns. Built on the built-in
 * Modal, so it works on iPhone, Android and web. Done saves; Cancel, the
 * Android back button and tapping outside close without saving.
 */
export function TimePickerSheet({ visible, hour, minute, onDone, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      {/* Mounted only while open, so each opening starts from the saved time. */}
      {visible && <Sheet hour={hour} minute={minute} onDone={onDone} onCancel={onCancel} />}
    </Modal>
  );
}

function Sheet({ hour, minute, onDone, onCancel }: Omit<Props, 'visible'>) {
  const insets = useSafeAreaInsets();
  const start = to12Hour(hour);
  const [hour12, setHour12] = useState(start.hour12);
  // Only 5-minute steps are offered; a stored minute between steps snaps down.
  const [min, setMin] = useState(Math.floor(minute / 5) * 5);
  const [period, setPeriod] = useState<Period>(start.period);

  return (
    <View style={styles.backdrop}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onCancel}
        accessible={false}
        importantForAccessibility="no"
      />
      <View
        style={[styles.sheet, { paddingBottom: insets.bottom + REMINDERS.sheetBottomGap }]}
        accessibilityViewIsModal
      >
        <Text style={styles.title} accessibilityRole="header">
          Reminder time
        </Text>

        <View style={styles.columns}>
          <Column
            values={HOURS_12}
            selected={hour12}
            onSelect={setHour12}
            text={String}
            label={(h) => `Hour ${h}`}
          />
          <Column
            values={MINUTES}
            selected={min}
            onSelect={setMin}
            text={padMinute}
            label={(m) => `Minute ${m}`}
          />
          <Column values={PERIODS} selected={period} onSelect={setPeriod} text={String} label={String} />
        </View>

        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" style={[styles.button, styles.cancel]} onPress={onCancel}>
            <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.done]}
            onPress={() => onDone(to24Hour(hour12, period), min)}
          >
            <Text style={[styles.buttonText, styles.doneText]}>Done</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

type ColumnProps<T extends string | number> = {
  values: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
  text: (value: T) => string;
  label: (value: T) => string;
};

function Column<T extends string | number>({ values, selected, onSelect, text, label }: ColumnProps<T>) {
  const ref = useRef<ScrollViewInstance>(null);

  // Opens with the selected option in the middle of the column.
  const scrollToSelected = () => {
    const index = values.indexOf(selected);
    const middle = Math.floor(REMINDERS.visibleOptions / 2);
    const y = Math.max(0, (index - middle) * REMINDERS.optionHeight);
    ref.current?.scrollTo({ y, animated: false });
  };

  return (
    <ScrollView
      ref={ref}
      style={styles.column}
      onLayout={scrollToSelected}
      showsVerticalScrollIndicator={false}
    >
      {values.map((value) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label(value)}
            accessibilityState={{ selected: isSelected }}
            style={[styles.option, isSelected && styles.optionSelected]}
            onPress={() => onSelect(value)}
          >
            <Text style={isSelected ? styles.optionTextSelected : styles.optionText}>
              {text(value)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: REMINDERS.backdrop,
  },
  sheet: {
    paddingTop: REMINDERS.sheetPaddingTop,
    paddingHorizontal: SPACING.screenX,
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  title: {
    ...TYPE.sectionHeading,
    color: COLORS.text,
    textAlign: 'center',
  },
  columns: {
    marginTop: REMINDERS.columnsMarginTop,
    flexDirection: 'row',
    gap: REMINDERS.columnGap,
  },
  column: {
    flex: 1,
    height: REMINDERS.visibleOptions * REMINDERS.optionHeight,
  },
  option: {
    height: REMINDERS.optionHeight,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionSelected: {
    backgroundColor: GLASS.fill,
  },
  optionText: {
    ...TYPE.pickerOption,
    color: COLORS.muted,
  },
  optionTextSelected: {
    ...TYPE.pickerOptionSelected,
    color: COLORS.text,
  },
  buttons: {
    marginTop: REMINDERS.buttonsMarginTop,
    flexDirection: 'row',
    gap: REMINDERS.buttonGap,
  },
  button: {
    flex: 1,
    height: BUTTON.height,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: {
    borderWidth: 1,
    borderColor: GLASS.border,
    backgroundColor: GLASS.fill,
  },
  done: {
    backgroundColor: COLORS.white,
  },
  buttonText: {
    ...TYPE.button,
  },
  cancelText: {
    color: COLORS.text,
  },
  doneText: {
    color: COLORS.onWhite,
  },
});
