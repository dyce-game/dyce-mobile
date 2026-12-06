import { useState } from 'react';
import { Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { BrandLogo, TokenButton, useTheme } from '@dyce/ui';
import { authApi, sessionStore } from '@/lib/api';
import { track } from '@/lib/analytics';
import { config } from '@/lib/config';
import { authErrorMessage } from '../messages';
import { hrefForStep } from '../routes';
import { GoogleCancelled, GoogleUnavailable, getFirebaseIdToken } from '../google-native';
import {
  signInWithSocial,
  socialLabel,
  socialProviders,
  type SocialDeps,
  type SocialIntent,
  type SocialProvider,
} from '../social';

const deps: SocialDeps = {
  google: config.google,
  getFirebaseIdToken,
  exchange: (idToken) => authApi.signInWithGoogle(idToken),
  describe: authErrorMessage,
  isCancelled: (err) => err instanceof GoogleCancelled,
  isUnavailable: (err) => (err instanceof GoogleUnavailable ? err.message : null),
};

/**
 * "Get started with Google" / "Continue with Google", and on iOS the Apple one next to it. `intent` picks the words;
 * `onMessage` hears why a sign-in did not go through (shown by the screen, in its own error spot). A successful Google
 * sign-in starts the Dyce session and goes where the server says onboarding stands, exactly like a verified code.
 */
export function SocialButtons({
  intent,
  onMessage,
  tone = 'chip',
}: {
  intent: SocialIntent;
  onMessage: (message: string | undefined) => void;
  tone?: 'chip' | 'ember';
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const [busy, setBusy] = useState<SocialProvider | null>(null);

  async function go(provider: SocialProvider) {
    setBusy(provider);
    onMessage(undefined);
    try {
      const res = await signInWithSocial(provider, deps);
      if (!res.ok) {
        if (res.message) onMessage(res.message);
        return;
      }
      // No phone, so no phone country to remember.
      await sessionStore.getState().signIn(res.session, null);
      track({ name: 'signup_completed', step: 'google' });
      router.replace(hrefForStep(res.session.nextStep) as Href);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {socialProviders(Platform.OS).map((provider) => (
        <TokenButton
          key={provider}
          label={socialLabel(provider, intent)}
          tone={tone}
          disabled={busy !== null}
          leading={<BrandLogo name={provider} color={colors.text} />}
          onPress={() => void go(provider)}
        />
      ))}
    </>
  );
}
