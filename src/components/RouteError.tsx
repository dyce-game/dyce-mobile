import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { config } from '@/lib/config';

/**
 * What a screen shows when it crashes while drawing, instead of a blank white page. Used as the root
 * `ErrorBoundary` (app/_layout.tsx) and on the conversation route. It is plain React Native on purpose: it can
 * be drawn when the theme and the other providers are the thing that failed. Test builds show the error text (so a
 * crash on a phone can be read and reported); the production build shows only the friendly message.
 */
export function RouteError({
  error,
  retry,
  onBack,
}: {
  error: Error;
  retry: () => void | Promise<void>;
  /** Leave the screen (a route has somewhere to go back to; the root boundary does not). */
  onBack?: () => void;
}) {
  const dark = useColorScheme() === 'dark';
  const bg = dark ? '#0F1115' : '#FFFFFF';
  const fg = dark ? '#F4F5F7' : '#14161A';
  const sub = dark ? '#A3A8B3' : '#5B606B';
  const showDetail = config.appEnv !== 'production';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: fg }]}>
        Something went wrong
      </Text>
      <Text style={[styles.body, { color: sub }]}>
        This screen couldn&apos;t open. Your messages and Dyce Cash are safe.
      </Text>
      {showDetail ? (
        <ScrollView style={styles.detail} contentContainerStyle={styles.detailInner}>
          <Text selectable style={[styles.mono, { color: sub }]}>
            {String(error?.message ?? error)}
            {error?.stack ? `\n\n${error.stack.split('\n').slice(0, 8).join('\n')}` : ''}
          </Text>
        </ScrollView>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={() => void retry()}
          style={[styles.button, { backgroundColor: '#E8590C' }]}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            style={[styles.button, { backgroundColor: dark ? '#262A33' : '#ECEEF2' }]}
          >
            <Text style={[styles.buttonText, { color: fg }]}>Go back</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  detail: { maxHeight: 220, alignSelf: 'stretch' },
  detailInner: { padding: 4 },
  mono: { fontSize: 11, lineHeight: 16, fontFamily: 'monospace' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: {
    minHeight: 44,
    minWidth: 110,
    paddingHorizontal: 18,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
