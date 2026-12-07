import { readFileSync } from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * One config, three build variants (APP_ENV is set per profile in eas.json): development, preview, production.
 * Development has its own application id; preview and production share one (ADR-028), so a preview build replaces an installed Dyce.
 *
 * Env-driven values use EXPO_PUBLIC_* so they are inlined at build time. NO SECRETS belong here or in eas.json:
 * the app only ever holds a short-lived access token issued by dyce-backend. Everything configurable is listed in
 * `.env.example` and docs/RELEASE_CHECKLIST.md, and set per build profile with `eas env:create`.
 *
 * Bundle id `games.dyce.app` is a SUGGESTION until the store accounts exist ([HUMAN] decision 1).
 */
type AppEnv = 'development' | 'preview' | 'production';
const APP_ENV: AppEnv =
  process.env.APP_ENV === 'production' || process.env.APP_ENV === 'preview'
    ? process.env.APP_ENV
    : 'development';
const IS_PROD = APP_ENV === 'production';

/** The orange of the Dyce logo (sampled from the artwork): the splash, the Android icon background, notifications. */
const BRAND_ORANGE = '#DB3A0D';

const BASE_ID = 'games.dyce.app';

/**
 * Continue with Google (Firebase Authentication, ADR-026 here and ADR-050 in the backend). All public identifiers, set per
 * build profile (docs/MANUAL_CONFIGURATION.md). The iOS client id also gives the URL scheme the config plugin needs.
 */
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || null;
const GOOGLE_IOS_URL_SCHEME =
  GOOGLE_IOS_CLIENT_ID && GOOGLE_IOS_CLIENT_ID.endsWith('.apps.googleusercontent.com')
    ? `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT_ID.slice(0, -'.apps.googleusercontent.com'.length)}`
    : null;
const VARIANT = {
  production: { id: BASE_ID, name: 'Dyce', scheme: 'dyce' },
  // Preview shares the production package (one Firebase Android app, ADR-028); its own name and scheme still tell it apart.
  preview: { id: BASE_ID, name: 'Dyce Preview', scheme: 'dyce-preview' },
  development: { id: `${BASE_ID}.dev`, name: 'Dyce Dev', scheme: 'dyce-dev' },
}[APP_ENV];

/**
 * Firebase's Android file. Optional: the Google sign-in in the app uses the Firebase web config above and needs no file.
 * When the file exists AND has an app for this build's application id, Expo applies it at prebuild (it adds the Google
 * services Gradle plugin and puts the file in the Android project, so nothing is edited by hand in build.gradle). A file
 * for another id is ignored, because the Gradle plugin fails the whole build when the id is not in it. Location: the
 * project root (`google-services.json`), or the path in the GOOGLE_SERVICES_JSON file variable on EAS.
 */
function googleServicesFileFor(applicationId: string): string | undefined {
  const file = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
      client?: { client_info?: { android_client_info?: { package_name?: string } } }[];
    };
    const has = parsed.client?.some(
      (c) => c.client_info?.android_client_info?.package_name === applicationId,
    );
    return has ? file : undefined;
  } catch {
    return undefined; // no file, or not readable JSON: Google sign-in still works through the web config
  }
}
const GOOGLE_SERVICES_FILE = googleServicesFileFor(VARIANT.id);

const DOMAIN = 'dyce.games';
/**
 * Universal links (iOS) and app links (Android) for https://dyce.games. The app side is configured here; the
 * domain side needs the two files in public/.well-known (apple-app-site-association, assetlinks.json) served
 * from dyce.games with the Apple team id and the Play signing fingerprint filled in. Both need store accounts
 * (docs/BACKLOG.md). Only the PRODUCTION app claims the domain; beta builds open invites through the dyce-preview://
 * scheme. Until then invite links open the guest web game, and dyce://i/<token> opens the app.
 */
const LINK_PATHS = ['/i', '/r', '/u', '/s']; // invite, QR request, user, space

/**
 * Marketing version, shown in the stores. Bump it by hand for every store release (docs/RELEASE_CHECKLIST.md,
 * "Versioning"). The build number is NOT here: EAS assigns it (appVersionSource "remote" + autoIncrement).
 */
const VERSION = '0.1.0';

/**
 * The EAS project (linked with `eas init --id`, 2026-11-23). It is an identifier, not a secret; `EAS_PROJECT_ID`
 * overrides it for a fork or a staging project. Enables over-the-air updates.
 */
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? 'c29cc31f-6903-478e-9160-8d639e307eab';
/** Sentry source maps and native debug files upload at build time; needs SENTRY_AUTH_TOKEN as an EAS secret. */
const SENTRY_ORG = process.env.SENTRY_ORG;
const SENTRY_PROJECT = process.env.SENTRY_PROJECT;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: VARIANT.name,
  slug: 'dyce',
  // The Expo account that owns the EAS project (`eas init` asked for this; the project belongs to `kymsoft`, so
  // EAS commands must run logged in as that account or as a member of it).
  owner: 'kymsoft',
  scheme: VARIANT.scheme,
  version: VERSION,
  orientation: 'portrait',
  // The Dyce logo (a die in a speech bubble) on its orange. Made from the supplied artwork by the script that is
  // described in assets/brand/README.md.
  icon: './assets/brand/icon.png',
  userInterfaceStyle: 'automatic', // theme follows the device; there is no in-app toggle
  // OTA updates (EAS Update). The runtime version is a fingerprint of everything native, so an update is only ever
  // delivered to builds whose native code it was made for: a JS-only change ships over the air, a change to a
  // native dependency needs a new store build and the fingerprint changes by itself.
  runtimeVersion: { policy: 'fingerprint' },
  ...(EAS_PROJECT_ID
    ? {
        updates: {
          url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
          // Development builds load from Metro; never replace them with a published bundle.
          enabled: APP_ENV !== 'development',
          checkAutomatically: 'ON_LOAD' as const,
          fallbackToCacheTimeout: 0,
        },
      }
    : {}),
  ios: {
    bundleIdentifier: VARIANT.id,
    supportsTablet: false,
    ...(IS_PROD ? { associatedDomains: [`applinks:${DOMAIN}`] } : {}),
    // Standard encryption only (TLS): lets the App Store skip the export-compliance question on every upload.
    config: { usesNonExemptEncryption: false },
    /**
     * Privacy manifest (PrivacyInfo.xcprivacy; required for uploads since 2024-05-01). Expo's own modules and
     * Sentry ship their required-reason API entries, which Xcode merges at build time. This declares what the app
     * itself collects, to match docs/STORE_PRIVACY_ANSWERS.md section 2: keep the two in step. Nothing is used to
     * track people across other companies' apps or sites.
     */
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [
        ...(
          [
            'NSPrivacyCollectedDataTypePhoneNumber',
            'NSPrivacyCollectedDataTypeEmailAddress',
            'NSPrivacyCollectedDataTypeName',
            'NSPrivacyCollectedDataTypeContacts',
            'NSPrivacyCollectedDataTypeUserID',
            'NSPrivacyCollectedDataTypeDeviceID',
            'NSPrivacyCollectedDataTypeOtherUserContent',
            'NSPrivacyCollectedDataTypeGameplayContent',
            'NSPrivacyCollectedDataTypeCustomerSupport',
          ] as const
        ).map((type) => ({
          NSPrivacyCollectedDataType: type,
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
        })),
        // Only with the person's consent (Settings > Privacy), and not linked to who they are.
        ...(
          [
            'NSPrivacyCollectedDataTypeProductInteraction',
            'NSPrivacyCollectedDataTypeCrashData',
            'NSPrivacyCollectedDataTypePerformanceData',
          ] as const
        ).map((type) => ({
          NSPrivacyCollectedDataType: type,
          NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: [
            type === 'NSPrivacyCollectedDataTypeProductInteraction'
              ? 'NSPrivacyCollectedDataTypePurposeAnalytics'
              : 'NSPrivacyCollectedDataTypePurposeAppFunctionality',
          ],
        })),
      ],
    },
    infoPlist: {
      NSContactsUsageDescription:
        'Dyce finds friends who are already on Dyce. Phone numbers are checked on our server and never stored.',
      NSMotionUsageDescription: 'Dyce uses motion to flip your phone for Charades.',
      // Declare these WITH the feature that needs them (QR scanning, voice notes, photos, Face ID payments),
      // and update docs/STORE_PRIVACY_ANSWERS.md in the same change. Not used by the current build.
      //   NSCameraUsageDescription: 'Dyce uses the camera to scan Dyce QR codes and to take photos in chats.',
      //   NSMicrophoneUsageDescription: 'Dyce uses the microphone for voice notes.',
      //   NSPhotoLibraryUsageDescription: 'Dyce lets you pick photos to send and QR codes to scan.',
      //   NSFaceIDUsageDescription: 'Dyce uses Face ID to confirm payments.',
    },
  },
  android: {
    package: VARIANT.id,
    ...(GOOGLE_SERVICES_FILE ? { googleServicesFile: GOOGLE_SERVICES_FILE } : {}),
    // POST_NOTIFICATIONS is added by the expo-notifications plugin. CAMERA, RECORD_AUDIO and USE_BIOMETRIC are
    // added with the features that use them (see the iOS note above).
    permissions: ['READ_CONTACTS', 'VIBRATE'],
    // The die on a transparent layer; the system draws the orange behind it and masks the shape (circle, squircle).
    adaptiveIcon: {
      foregroundImage: './assets/brand/adaptive-icon.png',
      backgroundColor: BRAND_ORANGE,
    },
    ...(IS_PROD
      ? {
          intentFilters: [
            {
              action: 'VIEW',
              autoVerify: true,
              data: LINK_PATHS.map((pathPrefix) => ({ scheme: 'https', host: DOMAIN, pathPrefix })),
              category: ['BROWSABLE', 'DEFAULT'],
            },
          ],
        }
      : {}),
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/brand/favicon.png' },
  plugins: [
    'expo-router',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/brand/splash.png',
        imageWidth: 220,
        resizeMode: 'contain',
        backgroundColor: BRAND_ORANGE,
        // Dark mode keeps the same orange: it is the brand, and the die is white on it.
        dark: { image: './assets/brand/splash.png', backgroundColor: BRAND_ORANGE },
      },
    ],
    'expo-status-bar',
    // The Android date picker dialog (the date of birth): the app's orange and surfaces, light and dark. The iOS picker
    // is styled in code (src/features/profile/components/DatePickerField.ios.tsx).
    [
      '@react-native-community/datetimepicker',
      {
        android: {
          datePicker: {
            colorAccent: { light: '#B33416', dark: '#FF8F6B' },
            colorControlActivated: { light: '#B33416', dark: '#FF8F6B' },
            textColorPrimary: { light: '#1B140F', dark: '#F7F1E8' },
            textColorSecondary: { light: '#6F655B', dark: '#ABA196' },
            windowBackground: { light: '#FFFFFF', dark: '#1D1916' },
          },
        },
      },
    ],
    // The Google sign-in sheet. On iOS the plugin needs the reversed iOS client id; without it the iPhone build simply
    // has no Google button that works (Android needs no plugin options).
    ...(GOOGLE_IOS_URL_SCHEME
      ? [
          [
            '@react-native-google-signin/google-signin',
            { iosUrlScheme: GOOGLE_IOS_URL_SCHEME },
          ] as [string, object],
        ]
      : []),
    // Release builds skip R8: it broke every game that draws with expo-gl (plugins/android-release.js).
    './plugins/android-release.js',
    // The status-bar icon for a push notification: the die as a white silhouette (Android draws only its shape).
    ['expo-notifications', { icon: './assets/brand/notification-icon.png', color: BRAND_ORANGE }],
    [
      'expo-contacts',
      {
        contactsPermission:
          'Dyce finds friends who are already on Dyce. Phone numbers are checked on our server and never stored.',
      },
    ],
    // Uploads source maps + native debug symbols so crash reports are readable. Only when the project is named.
    ...(SENTRY_ORG && SENTRY_PROJECT
      ? [
          ['@sentry/react-native/expo', { organization: SENTRY_ORG, project: SENTRY_PROJECT }] as [
            string,
            object,
          ],
        ]
      : []),
  ],
  experiments: { typedRoutes: true },
  extra: {
    appEnv: APP_ENV,
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
    gameServerUrl: process.env.EXPO_PUBLIC_GAME_SERVER_URL ?? 'ws://localhost:2567',
    // Store pages for the invite landing page's "Get it on iPhone / Android"; unset until the listings exist.
    iosStoreUrl: process.env.EXPO_PUBLIC_IOS_STORE_URL ?? null,
    androidStoreUrl: process.env.EXPO_PUBLIC_ANDROID_STORE_URL ?? null,
    // Observability: both are no-ops when unset (nothing is loaded, nothing is sent).
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? null,
    posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY ?? null,
    posthogHost: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? null,
    // Published contact and policy pages (Apple 1.2, 1.5, 5.1.1(i)); the defaults are the planned addresses.
    supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? null,
    privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL ?? null,
    termsUrl: process.env.EXPO_PUBLIC_TERMS_URL ?? null,
    // Continue with Google: public ids only. Any of them missing = the button explains it is not set up.
    googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? null,
    googleIosClientId: GOOGLE_IOS_CLIENT_ID,
    firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? null,
    firebaseAuthDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? null,
    firebaseProjectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? null,
    firebaseAppId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? null,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
