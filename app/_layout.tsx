// Error reporting starts first, so a crash during startup is captured. A no-op without a Sentry DSN.
import '@/lib/monitoring';
import { useEffect } from 'react';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@dyce/ui';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { RouteError } from '@/components/RouteError';
import { useBootstrapSession } from '@/features/auth/use-session';
import { RealtimeBridge } from '@/features/chat/RealtimeBridge';
import { PushBridge } from '@/features/notifications/PushBridge';
import { PendingInviteRedirect } from '@/features/invites/PendingInviteRedirect';
import { AppProviders } from '@/providers/AppProviders';
import { hideSplash, useAppFonts } from '@/providers/fonts';

/**
 * Any screen that crashes while drawing lands here, so a failure reads as "Something went wrong" (with the
 * error text in test builds) and not as a blank white page.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <RouteError error={error} retry={retry} />;
}

function ThemedStack() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="search" options={{ presentation: 'modal' }} />
        {/* Send and Request are bottom sheets over a dimmed screen (design: SendMoney, RequestMoney) */}
        <Stack.Screen
          name="wallet/send"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
        {/* The Games drawer rises from the bottom as an opaque full-height screen (src/components/ModalFrame.tsx). It
            was a see-through sheet with a fade, which came up blank white on Android. */}
        <Stack.Screen
          name="games/index"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        {/* The date of birth, asked when accepting a first Pool game (same kind of screen as the Games list) */}
        <Stack.Screen
          name="games/age"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        {/* Streak lost and the streak saver: a card over the result (design: StreakLost) */}
        <Stack.Screen
          name="streak"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
        <Stack.Screen
          name="wallet/request/index"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const fontsReady = useAppFonts();
  const sessionReady = useBootstrapSession();
  const ready = fontsReady && sessionReady;

  useEffect(() => {
    if (ready) hideSplash();
  }, [ready]);

  if (!ready) return null; // splash screen is still showing
  return (
    <AppProviders>
      <RealtimeBridge />
      <PushBridge />
      <PendingInviteRedirect />
      {/* Every screen and bottom sheet with an input rides above the keyboard (src/components/KeyboardSafe.tsx) */}
      <KeyboardSafe>
        <ThemedStack />
      </KeyboardSafe>
    </AppProviders>
  );
}
