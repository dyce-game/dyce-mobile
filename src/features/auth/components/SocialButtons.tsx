import { useState } from 'react';
import { Platform } from 'react-native';
import { BrandLogo, TokenButton, useTheme } from '@dyce/ui';
import {
  signInWithSocial,
  socialLabel,
  socialProviders,
  type SocialIntent,
  type SocialProvider,
} from '../social';

/**
 * "Get started with Google" / "Continue with Google", and on iOS the Apple one next to it. `intent` picks the words;
 * `onMessage` hears why a sign-in did not go through (shown by the screen, in its own error spot).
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
  const [busy, setBusy] = useState<SocialProvider | null>(null);

  async function go(provider: SocialProvider) {
    setBusy(provider);
    onMessage(undefined);
    try {
      const res = await signInWithSocial(provider);
      if (!res.ok) onMessage(res.message);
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
