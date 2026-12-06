import { useRef, useState, type ElementRef } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextStyle } from 'react-native';
import { MAX_FONT_SCALE, Text, brand, useTheme } from '@dyce/ui';
import { digits, type DobParts } from '../date-of-birth';

type Box = 'day' | 'month' | 'year';

/**
 * The date of birth as three boxes, day, month and year, with the number pad. Typing a full day or month moves to the
 * next box, and backspace on an empty box goes back. It only holds what was typed: `dateOfBirthFrom`
 * (../date-of-birth) turns it into a date and says what is wrong. Used in onboarding and in the Pool age gate.
 */
export function DateOfBirthField({
  value,
  onChange,
  error,
  onSubmit,
  autoFocus,
  disabled,
}: {
  value: DobParts;
  onChange: (next: DobParts) => void;
  error?: string;
  onSubmit?: () => void;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState<Box | null>(null);
  const refs = {
    day: useRef<ElementRef<typeof TextInput>>(null),
    month: useRef<ElementRef<typeof TextInput>>(null),
    year: useRef<ElementRef<typeof TextInput>>(null),
  };

  // The latest value, updated the moment a box changes (not when the screen next draws), so two quick keystrokes in
  // different boxes can't overwrite each other with a stale copy.
  const latest = useRef(value);
  latest.current = value;

  const set = (box: Box, text: string) => {
    const next = digits(text, box === 'year' ? 4 : 2);
    latest.current = { ...latest.current, [box]: next };
    onChange(latest.current);
    // a full day or month moves on
    if (box === 'day' && next.length === 2) refs.month.current?.focus();
    if (box === 'month' && next.length === 2) refs.year.current?.focus();
  };

  const back = (box: Box, key: string) => {
    if (key !== 'Backspace' || latest.current[box] !== '') return;
    if (box === 'month') refs.day.current?.focus();
    if (box === 'year') refs.month.current?.focus();
  };

  const boxes: { box: Box; label: string; placeholder: string; flex: number; max: number }[] = [
    { box: 'day', label: 'Day', placeholder: 'DD', flex: 1, max: 2 },
    { box: 'month', label: 'Month', placeholder: 'MM', flex: 1, max: 2 },
    { box: 'year', label: 'Year', placeholder: 'YYYY', flex: 1.6, max: 4 },
  ];

  return (
    <View accessibilityLabel="Date of birth" accessible={false} style={styles.wrap}>
      <View style={styles.row}>
        {boxes.map(({ box, label, placeholder, flex, max }) => (
          <View key={box} style={[styles.cell, { flex }]}>
            <Text variant="footnote" color="sub">
              {label}
            </Text>
            <TextInput
              ref={refs[box]}
              value={value[box]}
              onChangeText={(t) => set(box, t)}
              onKeyPress={(e) => back(box, e.nativeEvent.key)}
              onFocus={() => setFocused(box)}
              onBlur={() => setFocused((f) => (f === box ? null : f))}
              onSubmitEditing={box === 'year' ? onSubmit : undefined}
              keyboardType="number-pad"
              maxLength={max}
              placeholder={placeholder}
              placeholderTextColor={colors.sub}
              autoFocus={autoFocus && box === 'day'}
              editable={!disabled}
              returnKeyType={box === 'year' ? 'done' : 'next'}
              accessibilityLabel={`${label} you were born`}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              selectTextOnFocus
              style={[
                styles.input,
                webNoOutline,
                {
                  color: colors.text,
                  backgroundColor: colors.chip,
                  borderColor: error
                    ? colors.accent
                    : focused === box
                      ? brand.ember.fill
                      : 'transparent',
                },
              ]}
            />
          </View>
        ))}
      </View>
      {error ? (
        <Text variant="footnote" color="accent" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', gap: 10 },
  cell: { gap: 6, minWidth: 0 },
  input: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 2,
    textAlign: 'center',
    fontFamily: 'Figtree_600SemiBold',
    fontSize: 20,
    paddingHorizontal: 8,
  },
});

// The field draws its own focus ring, so the browser's outline is off on web (the cast: RN's types lack it).
const webNoOutline: TextStyle | undefined =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined;
