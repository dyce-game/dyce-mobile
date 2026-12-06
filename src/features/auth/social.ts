import type { SessionResponse } from '@dyce/shared';
import type { GoogleConfig } from './google-config';

/**
 * Signing in with Google or Apple: which buttons to show, what they say, and the sign-in itself. The steps that touch
 * the phone's native modules and the network are passed in (`SocialDeps`), so the rules here are tested without a device.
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

/** `message` is absent when the person simply closed the sheet: nothing to tell them. */
export type SocialResult = { ok: true; session: SessionResponse } | { ok: false; message?: string };

export type SocialDeps = {
  /** Null when this build has no Firebase project / Google client ids. */
  google: GoogleConfig | null;
  /** Google's sheet, then Firebase: the Firebase ID token. Throws `GoogleCancelled` / `GoogleUnavailable`. */
  getFirebaseIdToken: (cfg: GoogleConfig) => Promise<string>;
  /** Trades the Firebase ID token for a Dyce session (POST /auth/google). */
  exchange: (idToken: string) => Promise<SessionResponse>;
  /** The words for an error from the server or the native side. */
  describe: (err: unknown) => string;
  /** Recognises the two native outcomes that are not failures to explain. */
  isCancelled: (err: unknown) => boolean;
  isUnavailable: (err: unknown) => string | null;
};

const NOT_YET = (p: SocialProvider) =>
  `Signing in with ${NAMES[p]} isn't available yet. Use your phone number or email for now.`;

export async function signInWithSocial(
  provider: SocialProvider,
  deps: SocialDeps,
): Promise<SocialResult> {
  // Apple needs an Apple developer account, a Services ID and a key; it comes after Google (ADR-026).
  if (provider === 'apple') return { ok: false, message: NOT_YET('apple') };
  if (!deps.google) {
    return {
      ok: false,
      message:
        "Google sign-in isn't set up in this build yet. Use your phone number or email for now.",
    };
  }
  try {
    const idToken = await deps.getFirebaseIdToken(deps.google);
    return { ok: true, session: await deps.exchange(idToken) };
  } catch (err) {
    if (deps.isCancelled(err)) return { ok: false };
    const text = deps.isUnavailable(err);
    return { ok: false, message: text ?? deps.describe(err) };
  }
}
