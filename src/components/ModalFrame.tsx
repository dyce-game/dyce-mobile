import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, useTheme } from '@dyce/ui';

/**
 * A full-height screen presented from the bottom (the Games drawer). It is a plain, opaque screen: a grabber, a
 * close button and a scrolling body that fills the rest.
 *
 * The drawer used to be a bottom sheet drawn over a see-through route (`transparentModal` with a fade). On Android
 * that route came up as a blank white screen even though the screen had loaded its data; an ordinary opaque modal
 * has no transparency or fade to go wrong, and the body is a flex child that always has a height (the sheet's was
 * sized only by a `maxHeight`, which collapsed on some devices).
 */
export function ModalFrame({
  label,
  onClose,
  children,
}: {
  /** Names the screen for screen readers ("Games"). */
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      accessibilityLabel={label}
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.bar}>
        <View style={[styles.grabber, { backgroundColor: colors.line }]} aria-hidden />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          hitSlop={6}
          style={[styles.close, { backgroundColor: colors.chip }]}
        >
          <View style={styles.x}>
            <Icon name="plus" size={22} color={colors.text} />
          </View>
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { height: 56, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 40, height: 5, borderRadius: 3 },
  close: {
    position: 'absolute',
    right: 12,
    top: 6,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The "+" icon turned 45 degrees is the X (the icon set has no separate close glyph).
  x: { transform: [{ rotate: '45deg' }] },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
});
