import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTheme } from '@dyce/ui';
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
 * Android: the system calendar dialog (react-native-community/datetimepicker, `DateTimePickerAndroid`). It opens on
 * the year list, because a birth year is a long way back and the usual month-by-month calendar would take dozens of
 * taps. Select and Cancel are in the words and colours of the app; the dialog's own colours (accent, header, text) come
 * from the `@react-native-community/datetimepicker` plugin settings in app.config.ts, light and dark. The Material 3
 * design is not used: it needs a Material 3 app theme, which this app does not have.
 */
export function DatePickerField({ value, onChange, error, disabled }: DatePickerFieldProps) {
  const { colors } = useTheme();

  const open = () =>
    DateTimePickerAndroid.open({
      value: value ? localDateFromIso(value) : pickerStartDate(),
      mode: 'date',
      display: 'calendar',
      minimumDate: PICKER_MIN_DATE,
      maximumDate: pickerMaxDate(),
      startOnYearSelection: true,
      firstDayOfWeek: 1,
      positiveButton: { label: 'Select', textColor: colors.accent },
      negativeButton: { label: 'Cancel', textColor: colors.sub },
      onValueChange: (_event, date) => onChange(isoFromLocalDate(date)),
    });

  return (
    <DateFieldButton
      label="Date of birth"
      valueText={value ? formatBirthDate(value) : null}
      placeholder="Select your date of birth"
      error={error}
      disabled={disabled}
      onPress={open}
    />
  );
}
