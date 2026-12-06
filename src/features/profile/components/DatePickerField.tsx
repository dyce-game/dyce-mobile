import { useState } from 'react';
import { dateOfBirthFrom, EMPTY_DOB, type DobParts } from '../date-of-birth';
import { DateOfBirthField } from './DateOfBirthField';
import type { DatePickerFieldProps } from './date-picker-types';

/**
 * Everything that is not iOS or Android (the web build): the three number boxes. The phones have their own native
 * pickers (DatePickerField.ios.tsx and DatePickerField.android.tsx), and Metro takes those first on a phone.
 */
export function DatePickerField({ value, onChange, error, disabled }: DatePickerFieldProps) {
  const [parts, setParts] = useState<DobParts>(() => {
    if (!value) return EMPTY_DOB;
    const [year = '', month = '', day = ''] = value.split('-');
    return { day: String(Number(day)), month: String(Number(month)), year };
  });

  return (
    <DateOfBirthField
      value={parts}
      disabled={disabled}
      error={error}
      onChange={(next) => {
        setParts(next);
        const result = dateOfBirthFrom(next);
        onChange(result.ok ? result.date : null);
      }}
    />
  );
}
