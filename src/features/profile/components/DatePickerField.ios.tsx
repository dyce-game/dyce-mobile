import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Text, useTheme } from '@dyce/ui';
import {
  formatBirthDate,
  isoFromLocalDate,
  localDateFromIso,
  PICKER_MIN_DATE,
  pickerMaxDate,
  pickerStartDate,
} from '../date-of-birth';
import { DateFieldButton } from './DateFieldButton';
import type { DatePickerFieldProps } from './date-picker-types';

/**
 * iOS: a bottom sheet with the wheel picker (day, month, year), Cancel and Done above it. The wheels are the quickest
 * way to reach a birth year on iOS, and the sheet takes the app's own surface, text colour and light or dark look
 * (`themeVariant`, `textColor`), not the system's. Nothing is chosen until Done.
 */
export function DatePickerField({ value, onChange, error, disabled }: DatePickerFieldProps) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => pickerStartDate());

  function show() {
    setDraft(value ? localDateFromIso(value) : pickerStartDate());
    setOpen(true);
  }

  function done() {
    onChange(isoFromLocalDate(draft));
    setOpen(false);
  }

  return (
    <>
      <DateFieldButton
        label="Date of birth"
        valueText={value ? formatBirthDate(value) : null}
        placeholder="Select your date of birth"
        error={error}
        disabled={disabled}
        active={open}
        onPress={show}
      />
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
      >
        <View style={styles.root}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close without choosing a date"
            onPress={() => setOpen(false)}
            style={styles.dim}
          />
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={[styles.bar, { borderColor: colors.line }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={() => setOpen(false)}
                hitSlop={8}
                style={styles.action}
              >
                <Text variant="callout" color="sub">
                  Cancel
                </Text>
              </Pressable>
              <Text variant="callout" accessibilityRole="header">
                Date of birth
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Done, use this date"
                onPress={done}
                hitSlop={8}
                style={styles.action}
              >
                <Text variant="callout" color="accent" style={styles.done}>
                  Done
                </Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={draft}
              mode="date"
              display="spinner"
              minimumDate={PICKER_MIN_DATE}
              maximumDate={pickerMaxDate()}
              themeVariant={isDark ? 'dark' : 'light'}
              textColor={colors.text}
              onValueChange={(_event, date) => setDraft(date)}
              style={styles.picker}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingBottom: 28,
    overflow: 'hidden',
  },
  bar: {
    height: 56,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  action: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  done: { textAlign: 'right', fontFamily: 'Figtree_800ExtraBold' },
  picker: { height: 216 },
});
