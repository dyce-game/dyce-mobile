import { Platform } from 'react-native';
import type { GoogleConfig } from './google-config';

/** The person closed Google's sheet. Not an error: nothing is shown. */
export class GoogleCancelled extends Error {}
/** This build or device cannot do it (web, no Play services, no iOS client id). The text is shown as it is. */
export class GoogleUnavailable extends Error {}

/**
 * Google's own sign-in sheet, then Firebase Authentication, then the Firebase ID token that dyce-backend checks
 * (POST /auth/google). Firebase keeps nothing on the phone (in-memory persistence, signed out straight away): Dyce's
 * own session is the only one. The native modules are loaded here, on first use, so the rest of the app (and the unit
 * tests) never load them.
 */
export async function getFirebaseIdToken(cfg: GoogleConfig): Promise<string> {
  if (Platform.OS === 'web') {
    throw new GoogleUnavailable("Google sign-in isn't available in the browser yet. Use the app.");
  }
  if (Platform.OS === 'ios' && !cfg.iosClientId) {
    throw new GoogleUnavailable(
      "Google sign-in isn't set up for iPhone yet. Use your phone number or email.",
    );
  }

  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } =
    await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    webClientId: cfg.webClientId,
    ...(cfg.iosClientId ? { iosClientId: cfg.iosClientId } : {}),
  });

  let googleToken: string;
  try {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices();
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) throw new GoogleCancelled();
    if (!res.data.idToken)
      throw new GoogleUnavailable("Google didn't send a sign-in token. Please try again.");
    googleToken = res.data.idToken;
  } catch (err) {
    if (err instanceof GoogleCancelled || err instanceof GoogleUnavailable) throw err;
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) throw new GoogleCancelled();
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new GoogleUnavailable('Google Play services are needed to sign in with Google.');
      }
    }
    throw err;
  }

  const { getApp, getApps, initializeApp } = await import('firebase/app');
  const { GoogleAuthProvider, getAuth, inMemoryPersistence, initializeAuth, signInWithCredential } =
    await import('firebase/auth');
  const app = getApps().length > 0 ? getApp() : initializeApp(cfg.firebase);
  let auth;
  try {
    auth = initializeAuth(app, { persistence: inMemoryPersistence });
  } catch {
    auth = getAuth(app); // already initialised (a hot reload, or a second tap)
  }
  try {
    const result = await signInWithCredential(auth, GoogleAuthProvider.credential(googleToken));
    return await result.user.getIdToken();
  } finally {
    // Nothing of Firebase's stays signed in, and Google's picker is shown again next time.
    await auth.signOut().catch(() => undefined);
    await GoogleSignin.signOut().catch(() => undefined);
  }
}
