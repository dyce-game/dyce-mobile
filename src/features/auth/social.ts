/**
 * Signing in with Google or Apple: which buttons to show and what they say. Pure, so it is tested without a screen.
 *
 * Apple's rule (App Store 4.8) is that an app offering another company's sign-in on iPhone must offer Sign in with
 * Apple too, so Apple's button is shown on iOS only (it is not a thing on Android), and Google's everywhere.
 */
export type SocialProvider = 'google' | 'apple';

/** "start" is the sign-up wording on the welcome screen, "continue" the one on the login screen. */
export type SocialIntent = 'start' | 'continue';

/** The providers to offer on this platform, in the order they are shown. */
export function socialProviders(os: string): SocialProvider[] {
  return os === 'ios' ? ['google', 'apple'] : ['google'];
}

const NAMES: Record<SocialProvider, string> = { google: 'Google', apple: 'Apple' };

export function socialLabel(provider: SocialProvider, intent: SocialIntent): string {
  return `${intent === 'start' ? 'Get started' : 'Continue'} with ${NAMES[provider]}`;
}

export type SocialResult = { ok: false; message: string };

/**
 * Starts the sign-in with the chosen provider. The server side of this (checking Google's and Apple's identity
 * tokens and finding or creating the account) and the OAuth client ids are not set up yet, so for now it says so
 * plainly rather than doing nothing. This is the one function to replace when they are.
 */
export async function signInWithSocial(provider: SocialProvider): Promise<SocialResult> {
  return {
    ok: false,
    message: `Signing in with ${NAMES[provider]} isn't available yet. Use your phone number or email for now.`,
  };
}
