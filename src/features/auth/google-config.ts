/**
 * What "Continue with Google" needs, read from the build (EXPO_PUBLIC_* values, so nothing secret: these are the public
 * identifiers of the Firebase web app and of the Google OAuth clients; see docs/MANUAL_CONFIGURATION.md). Pure, so the
 * rules are tested without a device. When anything is missing the button says it is not set up instead of failing deep
 * inside a native module.
 */
export type GoogleConfig = {
  /** The Web OAuth client id Firebase made for the project: the audience of the Google token we trade with Firebase. */
  webClientId: string;
  /** The iOS OAuth client id. Without it iPhone builds cannot sign in with Google. */
  iosClientId: string | null;
  firebase: { apiKey: string; authDomain: string; projectId: string; appId: string };
};

export type GoogleConfigInput = {
  webClientId?: unknown;
  iosClientId?: unknown;
  firebaseApiKey?: unknown;
  firebaseAuthDomain?: unknown;
  firebaseProjectId?: unknown;
  firebaseAppId?: unknown;
};

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/** The config, or null when the web client id or any of the four Firebase values is missing. */
export function readGoogleConfig(input: GoogleConfigInput): GoogleConfig | null {
  const webClientId = str(input.webClientId);
  const apiKey = str(input.firebaseApiKey);
  const projectId = str(input.firebaseProjectId);
  const appId = str(input.firebaseAppId);
  if (!webClientId || !apiKey || !projectId || !appId) return null;
  return {
    webClientId,
    iosClientId: str(input.iosClientId),
    firebase: {
      apiKey,
      appId,
      projectId,
      authDomain: str(input.firebaseAuthDomain) ?? `${projectId}.firebaseapp.com`,
    },
  };
}

/**
 * The reversed iOS client id (`com.googleusercontent.apps.<id>`): the URL scheme Google's sign-in sheet returns to.
 * Needed at build time by the config plugin. Null for anything that is not an iOS OAuth client id.
 */
export function iosUrlSchemeFor(iosClientId: string | null | undefined): string | null {
  const id = str(iosClientId);
  const suffix = '.apps.googleusercontent.com';
  if (!id || !id.endsWith(suffix) || id.length === suffix.length) return null;
  return `com.googleusercontent.apps.${id.slice(0, -suffix.length)}`;
}
