export type DatePickerFieldProps = {
  /** The chosen date as `YYYY-MM-DD`, or null when nothing is chosen yet. */
  value: string | null;
  /** The new date, or null when what was typed (web only) is not a date. */
  onChange: (value: string | null) => void;
  /** Shown under the field, in the accent colour. */
  error?: string;
  disabled?: boolean;
};
