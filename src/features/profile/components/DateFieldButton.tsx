import { Pressable, StyleSheet, View } from 'react-native';
import { Text, brand, useTheme } from '@dyce/ui';

/**
 * The field the native date pickers open from: a label, then the chosen date (or a prompt) in the same chip as the
 * text fields. It draws and reports a press; the iOS and Android pickers behind it are different
 * (DatePickerField.ios.tsx, DatePickerField.android.tsx).
 */
export function DateFieldButton({
  label,
  valueText,
  placeholder,
  error,
  disabled,
  active,
  onPress,
}: {
  label: string;
  valueText: string | null;
  placeholder: string;
  error?: string;
  disabled?: boolean;
  /** The picker is open: the field gets the focus ring. */
  active?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Text variant="footnote" color="sub">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          valueText ? `${label}, ${valueText}. Change` : `${label}. Choose a date`
        }
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[
          styles.field,
          {
            backgroundColor: colors.chip,
            borderColor: error ? colors.accent : active ? brand.ember.fill : 'transparent',
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Text
          variant="callout"
          color={valueText ? 'text' : 'sub'}
          style={styles.value}
          numberOfLines={1}
        >
          {valueText ?? placeholder}
        </Text>
        <Text variant="callout" color="accent">
          {valueText ? 'Change' : 'Choose'}
        </Text>
      </Pressable>
      {error ? (
        <Text variant="footnote" color="accent" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  field: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  value: { flex: 1, fontSize: 18, fontFamily: 'Figtree_600SemiBold' },
});
