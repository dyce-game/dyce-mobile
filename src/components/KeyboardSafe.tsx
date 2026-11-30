import { createContext, useContext, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

/**
 * Keeps what the person is typing in view: when the keyboard opens, the screen above it shrinks so a field or
 * the message composer at the bottom is lifted clear of the keyboard instead of hidden behind it.
 *
 * Android draws edge to edge now, so the system no longer resizes the window for the keyboard (that is why the
 * composer used to stay under it); `padding` makes the view itself make the room, on Android and iOS alike. The
 * whole app sits inside one of these (app/_layout.tsx), so every screen and every bottom sheet with an input is
 * covered. A screen may use `KeyboardSafe` again inside: it then does nothing extra, because two of them would
 * each add the keyboard's height.
 */
const Inside = createContext(false);

export function KeyboardSafe({
  children,
  style,
  keyboardVerticalOffset = 0,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  keyboardVerticalOffset?: number;
  /** Accepted so existing screens can swap `KeyboardAvoidingView` for this; the behaviour is always `padding`. */
  behavior?: unknown;
}) {
  const nested = useContext(Inside);
  if (nested) return <View style={[styles.fill, style]}>{children}</View>;
  return (
    <Inside.Provider value>
      <KeyboardAvoidingView
        style={[styles.fill, style]}
        behavior="padding"
        keyboardVerticalOffset={keyboardVerticalOffset}
      >
        {children}
      </KeyboardAvoidingView>
    </Inside.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
